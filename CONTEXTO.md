# HieloMania — Contexto del Proyecto

App web para la gestión de un negocio de venta de hielo, construida con **React** y **Google Apps Script** (integrado con **clasp** para desarrollo local y despliegue continuo, usando **Google Sheets** como base de datos).

---

## Stack Tecnológico

- **Frontend:** React (Vite + Tailwind CSS o similar, compilado en un único bundle HTML con `vite-plugin-singlefile` para servirse desde `HtmlService` de Google Apps Script, o estructura modular compatible con `clasp push`).
- **Backend:** Google Apps Script (`.gs` / `.ts` con `clasp`).
- **Base de datos:** Google Sheets (hojas dedicadas por entidad).
- **Despliegue / Sincronización:** `@google/clasp` (`clasp push`, `clasp deploy`).
- **Idioma de la app y commits:** Español.

---

## Requisitos Funcionales

### 1. Stock Disponible
- Visualizar en todo momento el stock actual disponible (por tipo/presentación de hielo si aplica, ej. bolsa 2kg, 5kg, barra, etc., o unidad general).
- Registrar ingresos / reposición de stock y ajustes manuales (mermas, roturas).
- Descuento automático del stock al registrar una venta.

### 2. Costos del Hielo
- Permitir al dueño registrar y actualizar el costo unitario de su hielo (el usuario conoce su costo de producción/compra).
- Guardar historial o costo vigente al momento de cada venta para calcular la ganancia real con precisión.

### 3. Registro de Ventas
- Flujo rápido y práctico para registrar una venta:
  - Selección rápida de cliente (opcional o "Consumidor Final" por defecto).
  - Cantidad de hielos vendidos (y tipo/presentación si hay más de uno).
  - Precio de venta (unitario o total) y método de pago (efectivo, transferencia, fiado/pendiente, etc. si aplica).
  - Fecha/hora automática (editable si se carga una venta atrasada).
- Cálculo automático de ingreso total, costo asociado y ganancia neta de la venta.

### 4. Registro Rápido de Clientes
- Alta ultrarrápida de clientes con datos mínimos (ej. Nombre/Apodo, Teléfono o Dirección/Zona opcional).
- Posibilidad de crear un cliente nuevo directamente desde el formulario de venta sin perder el flujo.

### 5. Dashboard Práctico
- Vista principal clara y enfocada en el uso diario desde celular o PC:
  - **Métricas clave:** Ventas totales (\$), Ganancias netas (\$), Cantidad de hielos vendidos (unidades/bolsas), Stock disponible actual.
  - **Filtros por período:**
    - Por **Día** (hoy / selector de fecha).
    - Por **Semana** (semana actual / últimas semanas).
    - Por **Mes** (mes actual / comparativa mensual).
  - Gráficos o resúmenes visuales simples para ver la evolución de ventas y ganancias.

---

## Estructura Sugerida de Google Sheets (Base de Datos)

| Hoja | Columnas sugeridas |
| :--- | :--- |
| `Productos` / `Stock` | `id`, `nombre`, `stock_actual`, `costo_unitario`, `precio_venta_sugerido`, `ultima_actualizacion` |
| `MovimientosStock` | `id`, `fecha`, `producto_id`, `tipo` (ingreso/venta/ajuste), `cantidad`, `costo_unitario`, `nota` |
| `Ventas` | `id`, `fecha`, `cliente_id`, `cliente_nombre`, `producto_id`, `cantidad`, `precio_unitario`, `costo_unitario`, `total_venta`, `ganancia`, `metodo_pago`, `nota` |
| `Clientes` | `id`, `nombre`, `telefono`, `direccion`, `nota`, `fecha_alta` |

---

## Decisiones Confirmadas y Próximos Pasos

1. **Producto único:** Vende únicamente **Bolsa de Hielo 10 kg** (con soporte opcional por si en el futuro agrega otro formato).
2. **Formas de pago:** Efectivo, Transferencia y **Fiado** (con filtro de fiados pendientes y cobro en 1 clic en Historial).
3. **Identidad visual:** **HieloMania Monday** (azul marino `#072b61`, celeste hielo `#0ea5e9`, dorado `#facc15`, fondo escarcha `#eef7ff`).
4. **Acceso:** Login local inicial (`Santiago` / `santiago2026`) modificable desde Cuenta y Datos.
5. **Próximo paso (integración):** Crear el Google Sheet, vincular `.clasp.json` y conectar `src/services/dataService.ts` con `gas/Code.gs`.
