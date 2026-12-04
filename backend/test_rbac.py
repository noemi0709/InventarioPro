"""Pruebas RBAC. Uso: python test_rbac.py  (usa SQLite temporal, NO toca tu base remota)"""
import os, sys, tempfile
os.environ['DATABASE_URL'] = 'sqlite:///' + os.path.join(tempfile.mkdtemp(), 'test.db')
os.environ['SECRET_KEY'] = 'test-secret'
from app import app, init_db

with app.app_context():
    init_db()
c = app.test_client()

USERS = {
    'Administrador': ('admin@inventariopro.mx', 'Admin123!'),
    'Almacenista':   ('almacen@inventariopro.mx', 'Almacen123!'),
    'Consulta':      ('consulta@inventariopro.mx', 'Consulta123!'),
}
H = {}
for rol, (e, p) in USERS.items():
    r = c.post('/api/auth/login', json={'email': e, 'password': p})
    assert r.status_code == 200, (rol, r.json)
    H[rol] = {'Authorization': 'Bearer ' + r.json['token']}

fallos = 0
def check(desc, resp, esperado):
    global fallos
    ok = resp.status_code == esperado
    fallos += not ok
    print(('  OK  ' if ok else ' FAIL ') + f'{desc:<58} -> {resp.status_code} (esperado {esperado})')

print('\n[Sin token / token falso]')
check('GET /api/productos sin token', c.get('/api/productos'), 401)
check('GET /api/productos token falso', c.get('/api/productos', headers={'Authorization': 'Bearer fake-jwt-token-role-administrador'}), 401)
check('GET /api/health (público)', c.get('/api/health'), 200)

n = 0
def nuevo_sku():
    global n; n += 1; return f'TST-{n:04d}'

for rol in USERS:
    h = H[rol]
    print(f'\n[{rol}]')
    esp = lambda ok: 200 if ok else 403
    admin, alm = rol == 'Administrador', rol == 'Almacenista'
    check('Ver productos', c.get('/api/productos', headers=h), 200)
    check('Ver movimientos', c.get('/api/movimientos', headers=h), 200)
    check('Ver dashboard', c.get('/api/analitica/dashboard', headers=h), 200)
    check('Exportar CSV', c.get('/api/reportes/csv/inventario', headers=h), 200)
    check('Crear producto', c.post('/api/productos', headers=h, json={'sku': nuevo_sku(), 'nombre': 'Prueba', 'categoria_id': 1}), 201 if (admin or alm) else 403)
    check('Editar producto', c.put('/api/productos/1', headers=h, json={'stock_minimo': 41}), esp(admin or alm))
    check('Registrar ENTRADA', c.post('/api/movimientos', headers=h, json={'sku': 'ABA-0012', 'tipo': 'ENTRADA', 'cantidad': 1, 'motivo': 't'}), 201 if (admin or alm) else 403)
    check('Registrar SALIDA', c.post('/api/movimientos', headers=h, json={'sku': 'ABA-0012', 'tipo': 'SALIDA', 'cantidad': 1, 'motivo': 't'}), 201 if (admin or alm) else 403)
    check('Registrar AJUSTE', c.post('/api/movimientos', headers=h, json={'sku': 'ABA-0012', 'tipo': 'AJUSTE', 'cantidad': 100, 'motivo': 't'}), 201 if admin else 403)
    check('Crear categoría', c.post('/api/categorias', headers=h, json={'nombre': f'Cat-{rol}'}), 201 if (admin or alm) else 403)
    check('Eliminar categoría vacía', c.delete('/api/categorias/5', headers=h), esp(admin) if admin else 403)
    check('Listar usuarios', c.get('/api/usuarios', headers=h), esp(admin))

print('\n[Eliminar producto]')
check('Consulta elimina producto', c.delete('/api/productos/6', headers=H['Consulta']), 403)
check('Almacenista elimina producto', c.delete('/api/productos/6', headers=H['Almacenista']), 403)
check('Administrador elimina producto', c.delete('/api/productos/6', headers=H['Administrador']), 200)

print('\n[Auditoría]')
movs = c.get('/api/movimientos', headers=H['Administrador']).json
quienes = {m['usuario'] for m in movs[:6]}
print('  Usuarios en últimos movimientos:', quienes)

print(f'\n{"TODO OK" if not fallos else str(fallos) + " FALLOS"}')
sys.exit(1 if fallos else 0)
