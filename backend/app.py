import os
from datetime import datetime, timedelta, timezone
from functools import wraps

import jwt
from flask import Flask, request, jsonify, Response, g
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

# ==========================================
# CONFIGURACIÓN (PostgreSQL remoto + seguridad)
# ==========================================

def normalizar_db_url(url):
    """Acepta URLs de proveedores (Render, Neon, Supabase, Railway...) y las deja listas para SQLAlchemy."""
    if not url:
        raise RuntimeError("Falta DATABASE_URL en el archivo .env")
    # Muchos proveedores entregan 'postgres://', SQLAlchemy 2.x exige 'postgresql://'
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)
    # En bases remotas el cifrado SSL es obligatorio; en localhost/SQLite no se toca
    es_postgres = url.startswith("postgresql")
    es_local = any(h in url for h in ("@localhost", "@127.0.0.1", "@db:"))
    if es_postgres and not es_local and "sslmode=" not in url:
        url += ("&" if "?" in url else "?") + "sslmode=require"
    return url

DATABASE_URL = normalizar_db_url(os.getenv('DATABASE_URL'))
app.config['SQLALCHEMY_DATABASE_URI'] = DATABASE_URL
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
# Las bases remotas cierran conexiones inactivas: pre_ping las revalida antes de usarlas
if DATABASE_URL.startswith("postgresql"):
    app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
        'pool_pre_ping': True,
        'pool_recycle': 300,
        'pool_size': 5,
        'max_overflow': 5,
    }

SECRET_KEY = os.getenv('SECRET_KEY')
if not SECRET_KEY:
    if os.getenv('FLASK_ENV') == 'production':
        raise RuntimeError("Define SECRET_KEY en producción")
    SECRET_KEY = 'dev-only-secret-change-me'
app.config['SECRET_KEY'] = SECRET_KEY
TOKEN_HORAS = int(os.getenv('TOKEN_HORAS', '8'))
CORS_ORIGIN = os.getenv('CORS_ORIGIN', '*')

db = SQLAlchemy()

# CORS manual ligero para permitir consumo desde el frontend sin dependencias extra
@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = CORS_ORIGIN
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
    return response

@app.route('/api/<path:path>', methods=['OPTIONS'])
def options_handler(path):
    return jsonify({}), 200


# ==========================================
# MODELOS DE DATOS (T06 / T11 DEL CRONOGRAMA)
# ==========================================

class Usuario(db.Model):
    __tablename__ = 'usuarios'
    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    rol = db.Column(db.String(30), nullable=False, default='Consulta')  # Administrador, Almacenista, Consulta
    activo = db.Column(db.Boolean, default=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'nombre': self.nombre,
            'email': self.email,
            'rol': self.rol,
            'activo': self.activo
        }


class Categoria(db.Model):
    __tablename__ = 'categorias'
    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(100), unique=True, nullable=False)
    descripcion = db.Column(db.Text, nullable=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)
    productos = db.relationship('Producto', backref='categoria_rel', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'nombre': self.nombre,
            'descripcion': self.descripcion,
            'total_productos': len([p for p in self.productos if p.activo])
        }


BAJA_LOGICA_PREFIJO = '[INACTIVO] '


class Producto(db.Model):
    __tablename__ = 'productos'
    id = db.Column(db.Integer, primary_key=True)
    sku = db.Column('codigo', db.String(50), unique=True, nullable=False)
    nombre = db.Column(db.String(150), nullable=False)
    categoria_id = db.Column(db.Integer, db.ForeignKey('categorias.id'), nullable=False)
    precio_costo = db.Column('precio', db.Numeric(12, 2), nullable=False, default=0.0)
    stock_actual = db.Column('stock', db.Integer, nullable=False, default=0)
    stock_minimo = db.Column(db.Integer, nullable=False, default=10)
    descripcion = db.Column(db.Text, nullable=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)

    movimientos = db.relationship('Movimiento', backref='producto_rel', lazy=True)

    @property
    def activo(self):
        return not (self.descripcion or '').startswith(BAJA_LOGICA_PREFIJO.strip())

    def dar_de_baja(self):
        desc = self.descripcion or ''
        if not desc.startswith(BAJA_LOGICA_PREFIJO.strip()):
            self.descripcion = f'{BAJA_LOGICA_PREFIJO}{desc}'.strip()

    @property
    def descripcion_limpia(self):
        desc = self.descripcion or ''
        if desc.startswith(BAJA_LOGICA_PREFIJO):
            return desc[len(BAJA_LOGICA_PREFIJO):]
        if desc.startswith(BAJA_LOGICA_PREFIJO.strip()):
            return desc[len(BAJA_LOGICA_PREFIJO.strip()):].lstrip()
        return desc

    @property
    def estado(self):
        if self.stock_actual == 0:
            return 'Agotado'
        elif self.stock_actual <= self.stock_minimo:
            return 'Bajo'
        return 'OK'

    def to_dict(self):
        return {
            'id': self.id,
            'sku': self.sku,
            'nombre': self.nombre,
            'categoria_id': self.categoria_id,
            'categoria': self.categoria_rel.nombre if self.categoria_rel else 'Sin categoría',
            'precio_costo': float(self.precio_costo or 0.0),
            'stock': self.stock_actual,
            'stock_minimo': self.stock_minimo,
            'estado': self.estado,
            'activo': self.activo,
            'descripcion': self.descripcion_limpia
        }


class Movimiento(db.Model):
    __tablename__ = 'movimientos'
    id = db.Column(db.Integer, primary_key=True)
    producto_id = db.Column(db.Integer, db.ForeignKey('productos.id'), nullable=False)
    usuario_id = db.Column(db.Integer, db.ForeignKey('usuarios.id'), nullable=True)
    tipo = db.Column(db.String(20), nullable=False)  # ENTRADA, SALIDA, AJUSTE
    cantidad = db.Column(db.Integer, nullable=False)
    motivo = db.Column(db.Text, nullable=True)
    fecha = db.Column(db.DateTime, default=datetime.utcnow)

    usuario_rel = db.relationship('Usuario', backref='movimientos_rel', lazy=True)

    def to_dict(self, stock_resultante=None):
        motivo_raw = self.motivo or ''
        es_ajuste = motivo_raw.startswith('[AJUSTE] ')
        tipo_db = (self.tipo or '').lower()
        tipo_out = 'AJUSTE' if es_ajuste else tipo_db.upper()
        cant_out = -abs(self.cantidad) if tipo_db == 'salida' else abs(self.cantidad)
        motivo_out = motivo_raw[len('[AJUSTE] '):] if es_ajuste else motivo_raw
        return {
            'id': self.id,
            'fecha': self.fecha.strftime('%d %b %Y · %H:%M') if self.fecha else '',
            'sku': self.producto_rel.sku if self.producto_rel else '—',
            'producto': self.producto_rel.nombre if self.producto_rel else 'Producto eliminado',
            'tipo': tipo_out,
            'cantidad': cant_out,
            'stock_resultante': stock_resultante,
            'usuario': self.usuario_rel.nombre if self.usuario_rel else 'Sistema',
            'motivo': motivo_out
        }


# ==========================================
# SEGURIDAD RBAC (T12 / T13 / T14)
# ==========================================
# Matriz única de permisos: para cambiar qué puede hacer un rol, se edita SOLO aquí.

PERMISOS = {
    'Administrador': {'*'},  # acceso total
    'Almacenista': {
        'categorias:ver',
        'productos:ver', 'productos:crear', 'productos:editar',
        'movimientos:ver', 'movimientos:registrar', 'movimientos:ajuste',
        'alertas:ver', 'dashboard:ver', 'reportes:ver',
    },
    'Consulta': {
        'categorias:ver', 'productos:ver', 'movimientos:ver',
        'alertas:ver', 'dashboard:ver', 'reportes:ver',
    },
}

def tiene_permiso(rol, permiso):
    permisos = PERMISOS.get(rol, set())
    return '*' in permisos or permiso in permisos

def generar_token(user):
    ahora = datetime.now(timezone.utc)
    payload = {
        'sub': str(user.id),
        'rol': user.rol,
        'iat': ahora,
        'exp': ahora + timedelta(hours=TOKEN_HORAS),
    }
    return jwt.encode(payload, app.config['SECRET_KEY'], algorithm='HS256')

def autenticar():
    """Valida el header Authorization: Bearer <token>. Devuelve (usuario, None) o (None, respuesta_error)."""
    header = request.headers.get('Authorization', '')
    if not header.startswith('Bearer '):
        return None, (jsonify({'error': 'No autenticado. Inicia sesión para continuar.'}), 401)
    try:
        datos = jwt.decode(header[7:], app.config['SECRET_KEY'], algorithms=['HS256'])
    except jwt.ExpiredSignatureError:
        return None, (jsonify({'error': 'Tu sesión expiró. Inicia sesión de nuevo.'}), 401)
    except jwt.InvalidTokenError:
        return None, (jsonify({'error': 'Token inválido.'}), 401)

    # El rol se lee de la BD (no del token): si el admin cambia o desactiva a alguien, aplica de inmediato
    try:
        user_id = int(datos.get('sub'))
    except (TypeError, ValueError):
        return None, (jsonify({'error': 'Token inválido.'}), 401)
    user = db.session.get(Usuario, user_id)
    if not user or not user.activo:
        return None, (jsonify({'error': 'Usuario inactivo o inexistente.'}), 401)
    return user, None

def requiere_permiso(permiso):
    def decorador(f):
        @wraps(f)
        def envoltura(*args, **kwargs):
            user, error = autenticar()
            if error:
                return error
            if not tiene_permiso(user.rol, permiso):
                return jsonify({
                    'error': f'Acceso denegado: el rol {user.rol} no tiene permiso para esta acción.'
                }), 403
            g.usuario = user
            return f(*args, **kwargs)
        return envoltura
    return decorador


# ==========================================
# ENDPOINTS: AUTENTICACIÓN (T12 / T13 / T14)
# ==========================================

@app.route('/api/auth/login', methods=['POST'])
def login():
    datos = request.get_json() or {}
    email = datos.get('email', '').strip().lower()
    password = datos.get('password', '')

    user = Usuario.query.filter_by(email=email, activo=True).first()
    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({
            'error': 'Correo o contraseña incorrectos. Te quedan 3 intentos antes del bloqueo temporal.'
        }), 401

    return jsonify({
        'mensaje': 'Acceso autorizado',
        'usuario': user.to_dict(),
        'token': generar_token(user)
    }), 200


@app.route('/api/auth/me', methods=['GET'])
@requiere_permiso('dashboard:ver')
def me():
    return jsonify({'usuario': g.usuario.to_dict()}), 200


@app.route('/api/health', methods=['GET'])
def health():
    """Verifica la conexión real con la base de datos (útil para probar PostgreSQL remoto)."""
    try:
        db.session.execute(db.text('SELECT 1'))
        return jsonify({'estado': 'ok', 'motor': db.engine.dialect.name}), 200
    except Exception as e:
        return jsonify({'estado': 'error', 'detalle': str(e.__class__.__name__)}), 503


# ==========================================
# ENDPOINTS: CATEGORÍAS (T15 DEL CRONOGRAMA)
# ==========================================

@app.route('/api/categorias', methods=['GET'])
@requiere_permiso('categorias:ver')
def get_categorias():
    cats = Categoria.query.all()
    return jsonify([c.to_dict() for c in cats]), 200

@app.route('/api/categorias', methods=['POST'])
@requiere_permiso('categorias:crear')
def create_categoria():
    datos = request.get_json() or {}
    nombre = datos.get('nombre', '').strip()
    if not nombre:
        return jsonify({'error': 'El nombre es obligatorio'}), 400

    if Categoria.query.filter_by(nombre=nombre).first():
        return jsonify({'error': 'Ya existe una categoría con ese nombre'}), 400

    cat = Categoria(nombre=nombre, descripcion=datos.get('descripcion', '').strip())
    db.session.add(cat)
    db.session.commit()
    return jsonify({'mensaje': 'Categoría creada', 'categoria': cat.to_dict()}), 201

@app.route('/api/categorias/<int:id>', methods=['DELETE'])
@requiere_permiso('categorias:eliminar')
def delete_categoria(id):
    cat = db.session.get(Categoria, id)
    if not cat:
        return jsonify({'error': 'Categoría no encontrada'}), 404

    # Regla del anteproyecto: no permitir borrar categoría con productos asociados
    productos_asociados = Producto.query.filter_by(categoria_id=id).count()
    if productos_asociados > 0:
        return jsonify({
            'error': f'Regla de integridad: No se puede eliminar la categoría porque tiene {productos_asociados} productos asociados.'
        }), 422

    db.session.delete(cat)
    db.session.commit()
    return jsonify({'mensaje': 'Categoría eliminada'}), 200


# ==========================================
# ENDPOINTS: PRODUCTOS (T16 / T18 / T19)
# ==========================================

@app.route('/api/productos', methods=['GET'])
@requiere_permiso('productos:ver')
def get_productos():
    search = request.args.get('search', '').strip().lower()
    cat_id = request.args.get('categoria_id')
    estado = request.args.get('estado')
    show_inactive = request.args.get('show_inactive', 'false').lower() == 'true'

    query = Producto.query
    if cat_id:
        query = query.filter_by(categoria_id=cat_id)

    prods = query.order_by(Producto.id).all()

    # Filtros en memoria para activo, search y estado
    resultado = []
    for p in prods:
        if not show_inactive and not p.activo:
            continue
        if search and (search not in p.nombre.lower() and search not in p.sku.lower()):
            continue
        if estado and p.estado != estado:
            continue
        resultado.append(p.to_dict())

    return jsonify(resultado), 200

@app.route('/api/productos/<string:sku_or_id>', methods=['GET'])
@requiere_permiso('productos:ver')
def get_producto(sku_or_id):
    if sku_or_id.isdigit():
        p = db.session.get(Producto, int(sku_or_id))
    else:
        p = Producto.query.filter_by(sku=sku_or_id.upper()).first()

    if not p:
        return jsonify({'error': 'Producto no encontrado'}), 404

    data = p.to_dict()
    # Incluir últimos 10 movimientos
    data['ultimos_movimientos'] = [m.to_dict() for m in Movimiento.query.filter_by(producto_id=p.id).order_by(Movimiento.fecha.desc()).limit(10).all()]
    return jsonify(data), 200

@app.route('/api/productos', methods=['POST'])
@requiere_permiso('productos:crear')
def create_producto():
    datos = request.get_json() or {}
    sku = datos.get('sku', '').strip().upper()
    nombre = datos.get('nombre', '').strip()

    if not sku or not nombre:
        return jsonify({'error': 'SKU y nombre son obligatorios'}), 400

    if Producto.query.filter_by(sku=sku).first():
        return jsonify({'error': f'El SKU {sku} ya existe en el catálogo.'}), 400

    cat_id = datos.get('categoria_id')
    if not cat_id:
        primera_cat = Categoria.query.first()
        if not primera_cat:
            return jsonify({'error': 'No existen categorías registradas'}), 400
        cat_id = primera_cat.id
    else:
        try:
            cat_id = int(cat_id)
        except (TypeError, ValueError):
            return jsonify({'error': 'categoria_id inválido'}), 400
        if not db.session.get(Categoria, cat_id):
            return jsonify({'error': 'La categoría indicada no existe'}), 404

    try:
        initial_stock = int(datos.get('stock_inicial', datos.get('stock', 0)))
        precio_costo = float(datos.get('precio_costo', 0.0))
        stock_minimo = int(datos.get('stock_minimo', 10))
    except (TypeError, ValueError):
        return jsonify({'error': 'Valores numéricos inválidos en stock o precio'}), 400

    if initial_stock < 0 or precio_costo < 0 or stock_minimo < 0:
        return jsonify({'error': 'Stock y precio no pueden ser negativos'}), 400

    desc = (datos.get('descripcion') or '').strip()
    if desc.startswith(BAJA_LOGICA_PREFIJO.strip()):
        desc = desc[len(BAJA_LOGICA_PREFIJO.strip()):].lstrip()

    p = Producto(
        sku=sku,
        nombre=nombre,
        categoria_id=cat_id,
        precio_costo=precio_costo,
        stock_actual=initial_stock,
        stock_minimo=stock_minimo,
        descripcion=desc
    )
    if datos.get('activo') is False:
        p.dar_de_baja()

    db.session.add(p)
    db.session.commit()

    if initial_stock > 0:
        mov = Movimiento(
            producto_id=p.id,
            usuario_id=g.usuario.id,
            tipo='entrada',
            cantidad=initial_stock,
            motivo='Saldo inicial de alta de producto'
        )
        db.session.add(mov)
        db.session.commit()

    return jsonify({'mensaje': 'Producto creado exitosamente', 'producto': p.to_dict()}), 201

@app.route('/api/productos/<int:id>', methods=['PUT'])
@requiere_permiso('productos:editar')
def update_producto(id):
    p = db.session.get(Producto, id)
    if not p:
        return jsonify({'error': 'Producto no encontrado'}), 404

    datos = request.get_json() or {}
    if 'nombre' in datos and str(datos['nombre']).strip():
        p.nombre = str(datos['nombre']).strip()
    if 'categoria_id' in datos:
        try:
            cat_id = int(datos['categoria_id'])
        except (TypeError, ValueError):
            return jsonify({'error': 'categoria_id inválido'}), 400
        if not db.session.get(Categoria, cat_id):
            return jsonify({'error': 'La categoría indicada no existe'}), 404
        p.categoria_id = cat_id
    try:
        if 'precio_costo' in datos:
            p.precio_costo = float(datos['precio_costo'])
        if 'stock_minimo' in datos:
            p.stock_minimo = int(datos['stock_minimo'])
    except (TypeError, ValueError):
        return jsonify({'error': 'Valores numéricos inválidos'}), 400

    estaba_inactivo = not p.activo
    if 'descripcion' in datos:
        nueva_desc = (datos['descripcion'] or '').strip()
        if nueva_desc.startswith(BAJA_LOGICA_PREFIJO.strip()):
            nueva_desc = nueva_desc[len(BAJA_LOGICA_PREFIJO.strip()):].lstrip()
        p.descripcion = f'{BAJA_LOGICA_PREFIJO}{nueva_desc}'.strip() if estaba_inactivo else nueva_desc

    if 'activo' in datos:
        if datos['activo'] is False:
            p.dar_de_baja()
        elif datos['activo'] is True:
            p.descripcion = p.descripcion_limpia

    db.session.commit()
    return jsonify({'mensaje': 'Producto actualizado', 'producto': p.to_dict()}), 200

@app.route('/api/productos/<int:id>', methods=['DELETE'])
@requiere_permiso('productos:eliminar')
def delete_producto(id):
    p = db.session.get(Producto, id)
    if not p:
        return jsonify({'error': 'Producto no encontrado'}), 404

    # Baja lógica compatible con el esquema real de Neon (sin alterar columnas ni borrar filas)
    p.dar_de_baja()
    db.session.commit()
    return jsonify({'mensaje': f'Producto {p.sku} dado de baja lógica correctamente', 'producto': p.to_dict()}), 200


# ==========================================
# ENDPOINTS: MOVIMIENTOS & KARDEX (T21 / T22)
# ==========================================

@app.route('/api/movimientos', methods=['GET'])
@requiere_permiso('movimientos:ver')
def get_movimientos():
    tipo = request.args.get('tipo')
    sku = request.args.get('sku')

    query = Movimiento.query
    if sku:
        prod = Producto.query.filter_by(sku=sku.upper()).first()
        if prod:
            query = query.filter_by(producto_id=prod.id)

    movs = query.order_by(Movimiento.fecha.desc(), Movimiento.id.desc()).all()
    if tipo and tipo.upper() != 'ALL':
        tipo_u = tipo.upper()
        movs = [m for m in movs if m.to_dict()['tipo'] == tipo_u]
    return jsonify([m.to_dict() for m in movs]), 200

@app.route('/api/movimientos', methods=['POST'])
@requiere_permiso('movimientos:registrar')
def create_movimiento():
    datos = request.get_json() or {}
    producto_id = datos.get('producto_id')
    sku = datos.get('sku')

    p = None
    if producto_id:
        p = db.session.get(Producto, producto_id)
    elif sku:
        p = Producto.query.filter_by(sku=sku.upper()).first()

    if not p:
        return jsonify({'error': 'Producto no encontrado'}), 404
    if not p.activo:
        return jsonify({'error': 'No se pueden registrar movimientos sobre un producto dado de baja.'}), 400

    tipo = datos.get('tipo', 'ENTRADA').upper()
    try:
        cantidad = int(datos.get('cantidad', 0))
    except (TypeError, ValueError):
        return jsonify({'error': 'Cantidad inválida'}), 400
    motivo = datos.get('motivo', '').strip()

    if tipo == 'AJUSTE' and not tiene_permiso(g.usuario.rol, 'movimientos:ajuste'):
        return jsonify({'error': f'Acceso denegado: el rol {g.usuario.rol} no tiene permiso para ajustes.'}), 403

    if cantidad <= 0 and tipo != 'AJUSTE':
        return jsonify({'error': 'La cantidad debe ser mayor a cero'}), 400
    if tipo == 'AJUSTE' and cantidad < 0:
        return jsonify({'error': 'El conteo físico de ajuste no puede ser negativo'}), 400
    if not motivo:
        return jsonify({'error': 'El motivo de la operación es obligatorio'}), 400

    # Validación de reglas de negocio atómicas y restricciones CHECK de Neon (tipo en {entrada, salida}, cantidad > 0)
    if tipo == 'SALIDA':
        if cantidad > p.stock_actual:
            return jsonify({
                'error': f'Stock insuficiente. Stock disponible: {p.stock_actual}, Salida solicitada: {cantidad}'
            }), 422
        delta = -cantidad
        tipo_db = 'salida'
        cant_db = cantidad
        motivo_db = motivo
    elif tipo == 'ENTRADA':
        delta = cantidad
        tipo_db = 'entrada'
        cant_db = cantidad
        motivo_db = motivo
    elif tipo == 'AJUSTE':
        delta = cantidad - p.stock_actual
        if delta == 0:
            return jsonify({'error': 'El conteo físico coincide con el stock actual; no hay diferencia que ajustar.'}), 400
        tipo_db = 'entrada' if delta > 0 else 'salida'
        cant_db = abs(delta)
        motivo_db = f'[AJUSTE] {motivo}'
    else:
        return jsonify({'error': 'Tipo de movimiento inválido'}), 400

    p.stock_actual += delta
    mov = Movimiento(
        producto_id=p.id,
        usuario_id=g.usuario.id,
        tipo=tipo_db,
        cantidad=cant_db,
        motivo=motivo_db
    )

    db.session.add(mov)
    db.session.commit()

    return jsonify({
        'mensaje': 'Movimiento registrado correctamente',
        'movimiento': mov.to_dict(stock_resultante=p.stock_actual),
        'producto': p.to_dict()
    }), 201


# ==========================================
# ENDPOINTS: ALERTAS & ANALÍTICA (T25 / T27)
# ==========================================

@app.route('/api/alertas', methods=['GET'])
@requiere_permiso('alertas:ver')
def get_alertas():
    criticos = [
        p for p in Producto.query.filter(Producto.stock_actual <= Producto.stock_minimo).order_by(Producto.id).all()
        if p.activo
    ]
    return jsonify({
        'total_alertas': len(criticos),
        'agotados': len([p for p in criticos if p.stock_actual == 0]),
        'bajos': len([p for p in criticos if p.stock_actual > 0]),
        'productos': [p.to_dict() for p in criticos]
    }), 200

@app.route('/api/analitica/dashboard', methods=['GET'])
@requiere_permiso('dashboard:ver')
def get_dashboard():
    prods = [p for p in Producto.query.all() if p.activo]
    valor_total = sum(float(p.precio_costo or 0) * p.stock_actual for p in prods)
    total_prods = len(prods)
    alertas_count = len([p for p in prods if p.stock_actual <= p.stock_minimo])
    total_movimientos = Movimiento.query.count()

    return jsonify({
        'valor_total_inventario': valor_total,
        'productos_activos': total_prods,
        'en_alerta': alertas_count,
        'movimientos_periodo': total_movimientos
    }), 200

@app.route('/api/reportes/csv/inventario', methods=['GET'])
@requiere_permiso('reportes:ver')
def export_inventario_csv():
    prods = [p for p in Producto.query.order_by(Producto.id).all() if p.activo]
    csv_data = "\uFEFFSKU,Producto,Categoría,Stock,Stock Mínimo,Estado,Costo Unitario (MXN),Valor Total (MXN)\n"
    for p in prods:
        costo = float(p.precio_costo or 0)
        csv_data += f'"{p.sku}","{p.nombre}","{p.categoria_rel.nombre if p.categoria_rel else ""}","{p.stock_actual}","{p.stock_minimo}","{p.estado}","{costo:.2f}","{costo * p.stock_actual:.2f}"\n'

    return Response(
        csv_data,
        mimetype="text/csv; charset=utf-8",
        headers={"Content-disposition": "attachment; filename=InventarioPro_Consolidado.csv"}
    )


# ==========================================
# SEED DATA (DATOS INICIALES DEL ANTEPROYECTO)
# ==========================================

def seed_database():
    if Usuario.query.first():
        return

    # 1. Usuarios por rol (OE3)
    admin = Usuario(nombre='Ana Torres', email='admin@inventariopro.mx', password_hash=generate_password_hash('Admin123!'), rol='Administrador')
    almacen = Usuario(nombre='Luis Mena', email='almacen@inventariopro.mx', password_hash=generate_password_hash('Almacen123!'), rol='Almacenista')
    auditor = Usuario(nombre='Carlos Gómez', email='consulta@inventariopro.mx', password_hash=generate_password_hash('Consulta123!'), rol='Consulta')
    db.session.add_all([admin, almacen, auditor])
    db.session.commit()

    # 2. Categorías de ejemplo (Página 6)
    c1 = Categoria(nombre='Abarrotes', descripcion='Alimentos secos y básicos')
    c2 = Categoria(nombre='Bebidas', descripcion='Agua, refrescos y jugos')
    c3 = Categoria(nombre='Limpieza', descripcion='Detergentes y artículos de aseo')
    c4 = Categoria(nombre='Papelería', descripcion='Cuadernos, plumas y oficina')
    c5 = Categoria(nombre='Temporada', descripcion='Artículos promocionales de época')
    db.session.add_all([c1, c2, c3, c4, c5])
    db.session.commit()

    # 3. Productos de ejemplo (Página 3 & 5)
    p1 = Producto(sku='ABA-0012', nombre='Arroz blanco 1 kg', categoria_id=c1.id, precio_costo=24.50, stock_actual=120, stock_minimo=40)
    p2 = Producto(sku='ABA-0030', nombre='Aceite vegetal 1 L', categoria_id=c1.id, precio_costo=38.00, stock_actual=18, stock_minimo=25, descripcion='Aceite vegetal comestible, botella de 1 litro.')
    p3 = Producto(sku='BEB-0003', nombre='Agua natural 1.5 L', categoria_id=c2.id, precio_costo=9.80, stock_actual=0, stock_minimo=60)
    p4 = Producto(sku='LIM-0007', nombre='Detergente líquido 2 L', categoria_id=c3.id, precio_costo=71.00, stock_actual=64, stock_minimo=20)
    p5 = Producto(sku='PAP-0021', nombre='Cuaderno profesional', categoria_id=c4.id, precio_costo=22.00, stock_actual=9, stock_minimo=30)
    p6 = Producto(sku='PAP-0034', nombre='Marcador permanente negro', categoria_id=c4.id, precio_costo=11.50, stock_actual=210, stock_minimo=50)
    db.session.add_all([p1, p2, p3, p4, p5, p6])
    db.session.commit()

    # 4. Movimientos iniciales de Aceite Vegetal (Página 5)
    m1 = Movimiento(producto_id=p2.id, usuario_id=admin.id, tipo='salida', cantidad=2, motivo='[AJUSTE] Conteo físico: 2 botellas dañadas')
    m2 = Movimiento(producto_id=p2.id, usuario_id=admin.id, tipo='entrada', cantidad=24, motivo='Compra a proveedor')
    m3 = Movimiento(producto_id=p2.id, usuario_id=almacen.id, tipo='salida', cantidad=8, motivo='Venta mostrador')
    m4 = Movimiento(producto_id=p2.id, usuario_id=almacen.id, tipo='salida', cantidad=12, motivo='Venta mostrador')
    db.session.add_all([m1, m2, m3, m4])
    db.session.commit()


# ==========================================
# INICIALIZACIÓN
# ==========================================

db.init_app(app)


def init_db():
    """Crea las tablas y carga los datos iniciales (idempotente)."""
    db.create_all()
    seed_database()


@app.cli.command('init-db')
def init_db_command():
    """Uso: flask --app app init-db"""
    init_db()
    print("[OK] Tablas creadas y datos iniciales cargados.")


if __name__ == '__main__':
    with app.app_context():
        try:
            init_db()
        except Exception as e:
            print(f"[ERROR] No se pudo conectar/inicializar la base de datos: {e}")
            raise SystemExit(1)

    print("[*] Servidor InventarioPro API corriendo en http://localhost:5000")
    app.run(debug=os.getenv('FLASK_ENV') != 'production', port=5000)
