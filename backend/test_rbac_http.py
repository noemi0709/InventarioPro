"""Pruebas HTTP reales de autenticación JWT y permisos RBAC contra el servidor Flask."""

import json
import os
import sys
import time
import urllib.error
import urllib.request

BASE_URL = os.getenv('API_BASE_URL', 'http://127.0.0.1:5000')
resultados = []


def req(method, path, body=None, token=None):
    url = f"{BASE_URL}{path}"
    headers = {}
    data = None
    if token is not None:
        headers['Authorization'] = f'Bearer {token}'
    if body is not None:
        data = json.dumps(body).encode('utf-8')
        headers['Content-Type'] = 'application/json'

    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=25) as resp:
            raw = resp.read().decode('utf-8', errors='replace')
            try:
                parsed = json.loads(raw)
            except Exception:
                parsed = raw
            return resp.status, parsed
    except urllib.error.HTTPError as e:
        raw = e.read().decode('utf-8', errors='replace')
        try:
            parsed = json.loads(raw)
        except Exception:
            parsed = raw
        return e.code, parsed


def check(nombre, status, esperado, detalle=''):
    ok = (status == esperado) if isinstance(esperado, int) else (status in esperado)
    estado = 'PASS' if ok else 'FAIL'
    resultados.append((estado, nombre, status, esperado, detalle))
    print(f"[{estado}] {nombre} -> HTTP {status} (esperado {esperado}) {detalle}")
    if not ok:
        raise AssertionError(f"Fallo en '{nombre}': obtenido {status}, esperado {esperado}. Respuesta: {detalle}")


def main():
    ts = int(time.time())
    sku_alm = f"TEST-ALM-{ts}"
    sku_adm = f"TEST-ADM-{ts}"
    cat_test = f"TEST-CAT-{ts}"

    print(f"=== Iniciando pruebas HTTP reales RBAC contra {BASE_URL} ===\n")

    # 1. Healthcheck público
    st, data = req('GET', '/api/health')
    check('GET /api/health (público)', st, 200, f"motor={data.get('motor')}")

    # 2. Peticiones sin token -> 401
    for method, path in [
        ('GET', '/api/auth/me'),
        ('GET', '/api/productos'),
        ('GET', '/api/categorias'),
        ('GET', '/api/movimientos'),
        ('GET', '/api/alertas'),
        ('GET', '/api/analitica/dashboard'),
        ('GET', '/api/reportes/csv/inventario'),
        ('POST', '/api/productos'),
        ('POST', '/api/movimientos'),
    ]:
        st, _ = req(method, path, body={'sku': 'X'} if method == 'POST' else None)
        check(f"{method} {path} sin token", st, 401)

    # 3. Peticiones con token falso / manipulado -> 401
    fake_tokens = [
        'token-falso-123',
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwicm9sIjoiQWRtaW5pc3RyYWRvciJ9.firma_falsa',
    ]
    for i, ft in enumerate(fake_tokens, start=1):
        st, _ = req('GET', '/api/auth/me', token=ft)
        check(f"GET /api/auth/me con token falso #{i}", st, 401)
        st, _ = req('GET', '/api/productos', token=ft)
        check(f"GET /api/productos con token falso #{i}", st, 401)
        st, _ = req('POST', '/api/productos', body={'sku': 'TEST-FAKE', 'nombre': 'Fake'}, token=ft)
        check(f"POST /api/productos con token falso #{i}", st, 401)

    # 4. Login inválido -> 401
    st, _ = req('POST', '/api/auth/login', body={'email': 'admin@inventariopro.mx', 'password': 'Incorrecta'})
    check('POST /api/auth/login contraseña incorrecta', st, 401)

    # 5. Login de los 3 roles
    tokens = {}
    for email, pwd, expected_rol in [
        ('admin@inventariopro.mx', 'Admin123!', 'Administrador'),
        ('almacen@inventariopro.mx', 'Almacen123!', 'Almacenista'),
        ('consulta@inventariopro.mx', 'Consulta123!', 'Consulta'),
    ]:
        st, data = req('POST', '/api/auth/login', body={'email': email, 'password': pwd})
        check(f"Login {expected_rol} ({email})", st, 200)
        assert data['usuario']['rol'] == expected_rol
        tokens[expected_rol] = data['token']

        st_me, me_data = req('GET', '/api/auth/me', token=tokens[expected_rol])
        check(f"GET /api/auth/me ({expected_rol})", st_me, 200)
        assert me_data['usuario']['rol'] == expected_rol

    # 6. Verificar que GET /api/usuarios fue eliminado (404 o 405 por la regla OPTIONS /api/<path>)
    st, _ = req('GET', '/api/usuarios', token=tokens['Administrador'])
    check('GET /api/usuarios eliminado (Admin)', st, (404, 405))

    # 7. Pruebas rol Consulta (solo lectura)
    t_con = tokens['Consulta']
    for path in [
        '/api/categorias',
        '/api/productos',
        '/api/movimientos',
        '/api/alertas',
        '/api/analitica/dashboard',
        '/api/reportes/csv/inventario',
    ]:
        st, _ = req('GET', path, token=t_con)
        check(f"[Consulta] GET {path}", st, 200)

    for method, path, body in [
        ('POST', '/api/productos', {'sku': f'TEST-CON-{ts}', 'nombre': 'Bloqueado'}),
        ('PUT', '/api/productos/1', {'nombre': 'Bloqueado'}),
        ('DELETE', '/api/productos/1', None),
        ('POST', '/api/categorias', {'nombre': f'TEST-CAT-CON-{ts}'}),
        ('DELETE', '/api/categorias/1', None),
        ('POST', '/api/movimientos', {'producto_id': 1, 'tipo': 'ENTRADA', 'cantidad': 1, 'motivo': 'Test'}),
    ]:
        st, _ = req(method, path, body=body, token=t_con)
        check(f"[Consulta] {method} {path} bloqueado", st, 403)

    # 8. Pruebas rol Almacenista
    t_alm = tokens['Almacenista']
    for path in ['/api/categorias', '/api/productos', '/api/movimientos', '/api/alertas', '/api/analitica/dashboard']:
        st, _ = req('GET', path, token=t_alm)
        check(f"[Almacenista] GET {path}", st, 200)

    # Crear producto TEST-ALM-*
    st, data = req('POST', '/api/productos', body={
        'sku': sku_alm,
        'nombre': 'Producto Prueba Almacenista',
        'categoria_id': 1,
        'precio_costo': 50.0,
        'stock_inicial': 10,
        'stock_minimo': 3,
        'descripcion': 'Prueba automatizada RBAC'
    }, token=t_alm)
    check(f"[Almacenista] POST /api/productos ({sku_alm})", st, 201)
    id_alm = data['producto']['id']

    # Editar producto
    st, _ = req('PUT', f'/api/productos/{id_alm}', body={'nombre': 'Producto Prueba Almacenista Editado'}, token=t_alm)
    check(f"[Almacenista] PUT /api/productos/{id_alm}", st, 200)

    # Registrar entrada, salida y ajuste
    st, m_ent = req('POST', '/api/movimientos', body={'sku': sku_alm, 'tipo': 'ENTRADA', 'cantidad': 5, 'motivo': 'Prueba entrada'}, token=t_alm)
    check(f"[Almacenista] POST /api/movimientos ENTRADA", st, 201, f"stock={m_ent['producto']['stock']}")
    assert m_ent['producto']['stock'] == 15

    st, m_sal = req('POST', '/api/movimientos', body={'sku': sku_alm, 'tipo': 'SALIDA', 'cantidad': 3, 'motivo': 'Prueba salida'}, token=t_alm)
    check(f"[Almacenista] POST /api/movimientos SALIDA", st, 201, f"stock={m_sal['producto']['stock']}")
    assert m_sal['producto']['stock'] == 12

    st, m_aju = req('POST', '/api/movimientos', body={'sku': sku_alm, 'tipo': 'AJUSTE', 'cantidad': 8, 'motivo': 'Prueba ajuste físico'}, token=t_alm)
    check(f"[Almacenista] POST /api/movimientos AJUSTE", st, 201, f"stock={m_aju['producto']['stock']}")
    assert m_aju['producto']['stock'] == 8

    # Restricciones de Almacenista -> 403
    st, _ = req('DELETE', f'/api/productos/{id_alm}', token=t_alm)
    check(f"[Almacenista] DELETE /api/productos/{id_alm} bloqueado", st, 403)

    st, _ = req('POST', '/api/categorias', body={'nombre': cat_test, 'descripcion': 'Bloqueado'}, token=t_alm)
    check("[Almacenista] POST /api/categorias bloqueado", st, 403)

    st, _ = req('DELETE', '/api/categorias/1', token=t_alm)
    check("[Almacenista] DELETE /api/categorias/1 bloqueado", st, 403)

    # 9. Pruebas rol Administrador
    t_adm = tokens['Administrador']
    st, c_data = req('POST', '/api/categorias', body={'nombre': cat_test, 'descripcion': 'Categoría temporal prueba'}, token=t_adm)
    check(f"[Administrador] POST /api/categorias ({cat_test})", st, 201)
    cat_id = c_data['categoria']['id']

    # Probar regla de integridad 422 sobre categoría con productos existentes
    st, _ = req('DELETE', '/api/categorias/1', token=t_adm)
    check("[Administrador] DELETE /api/categorias/1 con productos -> 422", st, 422)

    # Eliminar categoría vacía recién creada
    st, _ = req('DELETE', f'/api/categorias/{cat_id}', token=t_adm)
    check(f"[Administrador] DELETE /api/categorias/{cat_id} (categoría vacía)", st, 200)

    st, p_adm = req('POST', '/api/productos', body={
        'sku': sku_adm,
        'nombre': 'Producto Prueba Admin',
        'categoria_id': 1,
        'precio_costo': 100.0,
        'stock_inicial': 5,
        'stock_minimo': 2,
        'descripcion': 'Prueba automatizada Admin'
    }, token=t_adm)
    check(f"[Administrador] POST /api/productos ({sku_adm})", st, 201)
    id_adm = p_adm['producto']['id']

    st, _ = req('PUT', f'/api/productos/{id_adm}', body={'precio_costo': 120.0}, token=t_adm)
    check(f"[Administrador] PUT /api/productos/{id_adm}", st, 200)

    st, _ = req('POST', '/api/movimientos', body={'sku': sku_adm, 'tipo': 'AJUSTE', 'cantidad': 4, 'motivo': 'Ajuste Admin'}, token=t_adm)
    check(f"[Administrador] POST /api/movimientos AJUSTE", st, 201)

    # Dar de baja lógica cualquier SKU TEST-* activo (incluyendo los recién creados)
    st, activos_pre = req('GET', '/api/productos', token=t_adm)
    check("[Administrador] GET /api/productos previos a baja TEST-*", st, 200)
    for prod_item in activos_pre:
        if prod_item['sku'].startswith('TEST-'):
            st_del, d_res = req('DELETE', f"/api/productos/{prod_item['id']}", token=t_adm)
            check(f"[Administrador] DELETE baja lógica {prod_item['sku']}", st_del, 200)
            assert d_res['producto']['activo'] is False

    # Confirmar que los TEST-* ya no aparecen en activos
    st, activos = req('GET', '/api/productos', token=t_adm)
    check("[Administrador] GET /api/productos activos excluye TEST-* dados de baja", st, 200)
    skus_activos = {p['sku'] for p in activos}
    assert not any(s.startswith('TEST-') for s in skus_activos)

    print(f"\n=== RESUMEN: {len(resultados)}/{len(resultados)} pruebas HTTP ejecutadas y aprobadas ===")


if __name__ == '__main__':
    try:
        main()
    except Exception as exc:
        print(f"\n[ERROR] {exc}", file=sys.stderr)
        sys.exit(1)
