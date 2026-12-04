# InventarioPro · Sistema Web de Gestión de Inventario y Almacén (React + Python Flask)

> **Proyecto de Estadía Profesional**  
> **Universidad Tecnológica Metropolitana de Aguascalientes (UTMA)**  
> **En colaboración con:** Teteocan Technologies  
> **Versión:** 2.4 Enterprise Production-Ready (React Edition)

---

## 📦 Paquete Completo Descargable (.ZIP)

El proyecto completo se encuentra empaquetado y listo para entregar o trasladar en:
- 📥 **`C:\Users\Usuario\InventarioPro_Completo.zip`**
- 📥 **`C:\Users\Usuario\InventarioPro\InventarioPro_Completo.zip`**

---

## 📋 Arquitectura del Proyecto

El sistema ha sido estructurado en una arquitectura Full-Stack desacoplada y moderna:

```text
InventarioPro/
│
├── 📁 frontend/                 # Aplicación Web React (Vite + Tailwind CSS + Lucide Icons)
│   ├── 📁 src/
│   │   ├── 📁 components/       # Login, Navbar, Sidebar, Dashboard, Products, Movements, Alerts, Reports, Users
│   │   ├── 📁 context/          # AuthContext (RBAC, sesión sin password en plano), InventoryContext (cálculos en tiempo real)
│   │   ├── 📁 services/         # api.js (consumo REST + fallback offline automático para evaluación)
│   │   ├── App.jsx              # Enrutador principal y estructura de vistas
│   │   ├── index.css            # Estilos corporativos y reglas @media print en carta horizontal
│   │   └── main.jsx             # Punto de montaje React
│   ├── 📁 public/assets/        # Warehouse background, render 3D de cajas con transparencia, etc.
│   ├── 📁 dist/                 # Build de producción optimizado listo para servir
│   ├── Dockerfile               # Despliegue en contenedor Nginx multi-stage
│   ├── package.json             # React 18, Vite 6, SheetJS (XLSX), Lucide, Tailwind
│   └── vite.config.js           # Proxy hacia backend /api en puerto 5000
│
├── 📁 backend/                  # API REST en Python Flask
│   ├── app.py                   # Endpoints REST (/api/auth/login, /api/productos, /api/movimientos, etc.)
│   ├── requirements.txt         # Flask, SQLAlchemy, Gunicorn, psycopg2, Werkzeug
│   ├── Dockerfile               # Contenedor Python 3.12 con Gunicorn
│   └── Procfile                 # Despliegue para Render / Heroku
│
├── 📁 assets/                   # Recursos visuales originales y paleta de colores
│   ├── warehouse-bg.jpg         # Fotografía frontal del almacén
│   ├── boxes-3d.png             # Render 3D con recorte transparente
│   └── paleta-colores.jpg       # Paleta cromática corporativa oficial
│
├── 📁 docs/                     # Memoria de estadía, cronograma Gantt y formatos UTMA
│   ├── InventarioPro · Pantallas.pdf
│   ├── InventarioPro_Cronograma_15_semanas.xlsx
│   ├── Memoria_de_Estadia_UTMA_con_indice (3).docx
│   └── PLANTILLA PRESENTACIÓN ESTADÍAS (1).pptx
│
├── docker-compose.yml           # Orquestación con 1 solo comando (docker compose up)
├── index.html / login.html      # Versión SPA standalone HTML de respaldo
└── README.md                    # Documentación técnica completa
```

---

## 🎨 Paleta de Colores Corporativa Oficial

| Color | Hex | Función |
| :--- | :--- | :--- |
| **Space Angel** | `#163E62` | Primario oscuro, barras de navegación, botones de acción principal, encabezados. |
| **Breonne Blue** | `#416799` | Secundario, bordes estructurales y tarjetas. |
| **Calm Day** | `#72A7D6` | Azul cielo, foco en inputs, elementos interactivos y gráficos. |
| **Bridal White** | `#F2F1F2` | Blanco neutro para fondos de lectura de alto contraste. |
| **York Plum** | `#DAC2EB` | Lavanda pastel para badges de rol y acentos. |
| **Tiffany Stone** | `#A5A2DA` | Lila azulado para estados hover y degradados sutiles. |

---

## 👥 Matriz de Roles (RBAC) y Credenciales de Evaluación

Se implementó autenticación estricta con **bloqueo temporal de 30 segundos tras 3 intentos fallidos**. **No se almacenan contraseñas en texto plano** en el almacenamiento del navegador.

| Rol | Correo Autorizado | Contraseña | Titular | Permisos Activos |
| :--- | :--- | :--- | :--- | :--- |
| **Administrador** | `admin@inventariopro.mx` | `Admin123!` | Ana Torres | **Control Maestro:** CRUD de productos, categorías, movimientos, ajustes, usuarios y reportes. |
| **Almacenista** | `almacen@inventariopro.mx` | `Almacen123!` | Luis Mena | **Operativo:** Registro de entradas, salidas y conteos físicos. Se oculta eliminar y editar usuarios. |
| **Consulta** | `consulta@inventariopro.mx` | `Consulta123!` | Carlos Gómez | **Auditoría (Solo Lectura):** Visualización de existencias, kardex y emisión/exportación de reportes ejecutivos. |

> 💡 **Selector Rápido para Evaluadores:** El botón *"Credenciales de Evaluación"* en la pantalla de Login autorrellena las credenciales con 1 clic sin tener que memorizarlas.

---

## 📊 Generador de Reportes Ejecutivos Auditables

El módulo de reportes genera documentos formales con:
1. **Membrete Formal:** Logotipo de Teteocan Technologies, UTMA, Folio único (`FOL-2026-XXXX`), fecha/hora y usuario emisor.
2. **4 KPIs Dinámicos:** Calculados en tiempo real sobre los datos reales del inventario.
3. **Fila de Totales de Control:** Sumatoria consolidada de piezas e inversión monetaria al pie de tabla.
4. **Firmas de Responsabilidad:** Bloques para *"Elaboró"* y *"Autorizó"*.
5. **Formatos de Exportación:**
   - 🖨️ **PDF / Imprimir:** Estilos `@media print` en tamaño carta horizontal (*landscape*), encabezado repetido y márgenes limpios.
   - 📊 **Excel Real (.xlsx):** Generado mediante la librería SheetJS (`xlsx`) con estructura tabular formal.
   - 📄 **CSV (UTF-8 con BOM):** Con prefijo `\uFEFF`, comillas escapadas y sanitización contra inyección de fórmulas.

---

## 🚀 Cómo Ejecutar el Proyecto

### Opción A: Frontend React (Modo Desarrollo)
```bash
cd C:\Users\Usuario\InventarioPro\frontend
npm run dev
```
Abre en tu navegador: [http://localhost:3000](http://localhost:3000)

### Opción B: Backend Flask (Opcional para API en vivo)
```bash
cd C:\Users\Usuario\InventarioPro\backend
pip install -r requirements.txt
python app.py
```
El backend correrá en `http://localhost:5000`. El frontend React se conectará automáticamente. Si el backend no está encendido, el frontend React entrará automáticamente en modo local seguro sin interrumpir la demostración.

### Opción C: Ejecución con Docker
```bash
cd C:\Users\Usuario\InventarioPro
docker compose up --build
```
Levanta tanto el frontend como el backend automáticamente.

---

*Desarrollado con rigor técnico y metodológico para la Universidad Tecnológica Metropolitana de Aguascalientes.*
