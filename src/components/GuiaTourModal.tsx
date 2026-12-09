import { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  History,
  Package,
  Users,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

interface GuiaTourModalProps {
  onClose: () => void;
  onIrASeccion: (tab: 'dashboard' | 'ventas' | 'historial' | 'stock' | 'clientes') => void;
}

const PASOS = [
  {
    id: 'dashboard' as const,
    titulo: 'Dashboard — Tu resumen ejecutivo',
    subtitulo: 'Vista general de cómo viene el negocio',
    icon: LayoutDashboard,
    queVes: [
      'Facturación, utilidad neta, volumen vendido y stock disponible.',
      'Filtros por Día, Semana o Mes con comparativa contra el período anterior.',
      'Gráficos de desempeño diario, estacionalidad semanal y mejores clientes.',
      'Alertas automáticas de stock bajo y cuentas por cobrar (fiados).',
    ],
    tip: 'Usalo al arrancar o cerrar el día para ver cuánto vendiste y qué stock te queda.',
  },
  {
    id: 'ventas' as const,
    titulo: 'Vender — Carga rápida en segundos',
    subtitulo: 'Pensada para cobrar ágil desde el celular o la PC',
    icon: ShoppingCart,
    queVes: [
      'Elegí el cliente (o creá uno nuevo en el momento sin salir de la venta).',
      'Botones de cantidad rápida (+1, 2, 5, 10, 20, 30) y ajuste manual.',
      'Precio unitario en Gs. editable (te avisa si vendés por debajo del costo).',
      'Formas de pago: Efectivo, Transferencia o Fiado, con descuento automático de stock.',
    ],
    tip: 'Si elegís "Fiado", el sistema te recuerda seleccionar un cliente con nombre para no perder el control.',
  },
  {
    id: 'historial' as const,
    titulo: 'Historial — Control y cobro de fiados',
    subtitulo: 'Todas tus ventas ordenadas y editables',
    icon: History,
    queVes: [
      'Buscador por cliente, producto o nota, más filtros por fecha y forma de pago.',
      'Pestaña destacada de Fiados con cobro en 1 clic (Efectivo o Transferencia).',
      'Edición completa de cualquier venta con recálculo automático de stock.',
      'Anulación de ventas que devuelve las unidades al stock y deja registro.',
    ],
    tip: 'Cuando un cliente te pague un fiado, entrá acá y tocá "Cobrar Ef." o "Transf." directo en la fila.',
  },
  {
    id: 'stock' as const,
    titulo: 'Productos — Stock, costos y precios',
    subtitulo: 'Administrá tu mercadería y tus márgenes',
    icon: Package,
    queVes: [
      'Carga rápida de mercadería (+10, +25, +50) con un toque.',
      'Edición de nombre, costo unitario y precio sugerido en Gs. viendo tu margen.',
      'Posibilidad de agregar nuevos formatos o presentaciones de hielo.',
      'Historial completo de movimientos: ingresos, ventas y ajustes manuales.',
    ],
    tip: 'Mantené actualizado el costo unitario para que el Dashboard calcule tu ganancia real con precisión.',
  },
  {
    id: 'clientes' as const,
    titulo: 'Clientes y Cuenta — Cartera y respaldos',
    subtitulo: 'Tus compradores frecuentes y la seguridad de tus datos',
    icon: Users,
    queVes: [
      'Listado de clientes con teléfono, dirección, nota, total comprado y fiado pendiente.',
      'Alta, edición y eliminación de clientes (protegiendo Consumidor Final).',
      'En tu usuario (arriba a la derecha): cambio de contraseña y respaldos JSON.',
      'Tus datos se guardan en la nube (Firebase) para usar desde celular o PC.',
    ],
    tip: 'Podés descargar un respaldo en JSON desde tu usuario cuando quieras tener una copia extra.',
  },
];

export function GuiaTourModal({ onClose, onIrASeccion }: GuiaTourModalProps) {
  const [pasoIdx, setPasoIdx] = useState(0);
  const paso = PASOS[pasoIdx];
  const Icon = paso.icon;
  const esPrimero = pasoIdx === 0;
  const esUltimo = pasoIdx === PASOS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-[#0a2e63]">
              Paso {pasoIdx + 1} de {PASOS.length}
            </span>
            <span className="text-xs font-medium text-slate-400">
              Recorrido por HieloMania
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            title="Cerrar guía"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Progress dots */}
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {PASOS.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPasoIdx(idx)}
              className={`h-1.5 rounded-full transition ${
                idx <= pasoIdx ? 'bg-[#0a2e63]' : 'bg-slate-200 hover:bg-slate-300'
              }`}
              title={p.titulo}
            />
          ))}
        </div>

        {/* Step Header */}
        <div className="mt-5 flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0a2e63] text-sky-300 shadow-xs">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#0a2e63]">{paso.titulo}</h3>
            <p className="text-xs text-slate-500">{paso.subtitulo}</p>
          </div>
        </div>

        {/* Bullet points */}
        <ul className="mt-4 space-y-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
          {paso.queVes.map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-xs text-slate-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {/* Tip */}
        <div className="mt-3 rounded-xl border border-sky-100 bg-sky-50/60 px-3.5 py-2.5 text-xs text-[#0a2e63]">
          <strong>Tip:</strong> {paso.tip}
        </div>

        {/* Footer Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onIrASeccion(paso.id);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50/50 px-3 py-2 text-xs font-bold text-[#0a2e63] transition hover:bg-sky-100/70"
          >
            Ir a esta sección
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={esPrimero}
              onClick={() => setPasoIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Anterior
            </button>

            {!esUltimo ? (
              <button
                type="button"
                onClick={() => setPasoIdx((i) => Math.min(PASOS.length - 1, i + 1))}
                className="inline-flex items-center gap-1 rounded-xl bg-[#0a2e63] px-4 py-2 text-xs font-bold text-white hover:bg-[#0f3d82]"
              >
                Siguiente
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                ¡Entendido!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
