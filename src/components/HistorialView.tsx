import { useMemo, useState } from 'react';
import {
  Search,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import type { DatosApp, MetodoPago, Venta } from '../types';
import { formatDateShort, formatMoney, toLocalDateKey, toLocalDateTimeInput } from '../utils/format';

interface HistorialViewProps {
  data: DatosApp;
  onEditarVenta: (input: {
    ventaId: string;
    fecha: string;
    clienteId: string;
    productoId: string;
    cantidad: number;
    precioUnitario: number;
    metodoPago: MetodoPago;
    nota?: string;
  }) => Promise<void>;
  onEliminarVenta: (ventaId: string) => Promise<void>;
}

export function HistorialView({
  data,
  onEditarVenta,
  onEliminarVenta,
}: HistorialViewProps) {
  const [busqueda, setBusqueda] = useState('');
  const [filtroPago, setFiltroPago] = useState<'todos' | MetodoPago>('todos');
  const [filtroFecha, setFiltroFecha] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  // Estado del modal de edición
  const [editando, setEditando] = useState<Venta | null>(null);
  const [editFecha, setEditFecha] = useState('');
  const [editClienteId, setEditClienteId] = useState('');
  const [editProductoId, setEditProductoId] = useState('');
  const [editCantidad, setEditCantidad] = useState(1);
  const [editPrecio, setEditPrecio] = useState(0);
  const [editPago, setEditPago] = useState<MetodoPago>('efectivo');
  const [editNota, setEditNota] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [procesandoId, setProcesandoId] = useState<string | null>(null);

  const cantidadFiados = useMemo(
    () => data.ventas.filter((v) => v.metodoPago === 'fiado').length,
    [data.ventas]
  );

  const ventasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return data.ventas.filter((v) => {
      if (filtroPago !== 'todos' && v.metodoPago !== filtroPago) return false;
      if (filtroFecha && toLocalDateKey(v.fecha) !== filtroFecha) return false;
      if (q) {
        const match =
          v.clienteNombre.toLowerCase().includes(q) ||
          v.productoNombre.toLowerCase().includes(q) ||
          v.nota?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [data.ventas, busqueda, filtroPago, filtroFecha]);

  const totales = useMemo(() => {
    return ventasFiltradas.reduce(
      (acc, v) => {
        acc.ventas += v.totalVenta;
        acc.ganancia += v.ganancia;
        acc.unidades += v.cantidad;
        return acc;
      },
      { ventas: 0, ganancia: 0, unidades: 0 }
    );
  }, [ventasFiltradas]);

  const abrirEdicion = (v: Venta) => {
    setError('');
    setEditando(v);
    setEditFecha(toLocalDateTimeInput(v.fecha));
    setEditClienteId(v.clienteId);
    setEditProductoId(v.productoId);
    setEditCantidad(v.cantidad);
    setEditPrecio(v.precioUnitario);
    setEditPago(v.metodoPago);
    setEditNota(v.nota ?? '');
  };

  const handleGuardarEdicion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editando || guardando) return;
    setError('');
    setGuardando(true);

    try {
      await onEditarVenta({
        ventaId: editando.id,
        fecha: new Date(editFecha).toISOString(),
        clienteId: editClienteId,
        productoId: editProductoId,
        cantidad: editCantidad,
        precioUnitario: editPrecio,
        metodoPago: editPago,
        nota: editNota,
      });
      setEditando(null);
      setMensaje('Transacción actualizada y stock recalculado.');
      setTimeout(() => setMensaje(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la venta');
    } finally {
      setGuardando(false);
    }
  };

  const handleMarcarCobrado = async (v: Venta, metodo: 'efectivo' | 'transferencia') => {
    if (procesandoId) return;
    setError('');
    setProcesandoId(v.id);
    try {
      await onEditarVenta({
        ventaId: v.id,
        fecha: v.fecha,
        clienteId: v.clienteId,
        productoId: v.productoId,
        cantidad: v.cantidad,
        precioUnitario: v.precioUnitario,
        metodoPago: metodo,
        nota: v.nota,
      });
      setMensaje(`Cobro registrado (${metodo}) para ${v.clienteNombre}.`);
      setTimeout(() => setMensaje(''), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar pago');
    } finally {
      setProcesandoId(null);
    }
  };

  const handleEliminarVenta = async (v: Venta) => {
    if (procesandoId) return;
    if (
      !window.confirm(
        `¿Anular la venta de ${v.clienteNombre} y devolver ${v.cantidad} u. al stock?`
      )
    ) {
      return;
    }
    setError('');
    setProcesandoId(v.id);
    try {
      await onEliminarVenta(v.id);
      setMensaje('Venta anulada y stock devuelto.');
      setTimeout(() => setMensaje(''), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo anular la venta');
    } finally {
      setProcesandoId(null);
    }
  };

  const prodEditado = data.productos.find((p) => p.id === editProductoId);
  const totalEditado = editCantidad * editPrecio;
  const costoUnitEditado =
    editando && editando.productoId === editProductoId
      ? editando.costoUnitario
      : (prodEditado?.costoUnitario ?? 0);
  const gananciaEditada = totalEditado - editCantidad * costoUnitEditado;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Registro de Operaciones
          </p>
          <h2 className="text-xl font-bold text-[#0a2e63]">Historial de Ventas</h2>
        </div>

        {/* Pestañas rápidas por forma de pago */}
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
          {(
            [
              { id: 'todos', label: 'Todas' },
              { id: 'efectivo', label: 'Efectivo' },
              { id: 'transferencia', label: 'Transferencia' },
              { id: 'fiado', label: `Fiados (${cantidadFiados})` },
            ] as const
          ).map((t) => {
            const active = filtroPago === t.id;
            const esFiadoAlerta = t.id === 'fiado' && cantidadFiados > 0 && !active;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setFiltroPago(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#0a2e63] text-white'
                    : esFiadoAlerta
                    ? 'text-amber-700 hover:bg-amber-50'
                    : 'text-slate-600 hover:text-[#0a2e63]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {mensaje && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          {mensaje}
        </div>
      )}

      {/* Buscador, fecha y totales en una barra unificada */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-12 sm:items-center">
        <div className="relative sm:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar cliente, producto o nota..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm focus:border-[#0a2e63] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 sm:col-span-3">
          <div className="relative w-full">
            <Calendar className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="date"
              value={filtroFecha}
              onChange={(e) => setFiltroFecha(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-2 text-sm focus:border-[#0a2e63] focus:bg-white focus:outline-none"
            />
          </div>
          {filtroFecha && (
            <button
              type="button"
              onClick={() => setFiltroFecha('')}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              title="Limpiar fecha"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 text-right sm:col-span-4 sm:justify-end sm:border-t-0 sm:pt-0">
          <div>
            <p className="text-[11px] font-semibold uppercase text-slate-400">
              {ventasFiltradas.length} op. ({totales.unidades} u.)
            </p>
            <p className="text-sm font-bold tabular-nums text-[#0a2e63]">
              {formatMoney(totales.ventas)}
            </p>
          </div>
          <div className="border-l border-slate-200 pl-4">
            <p className="text-[11px] font-semibold uppercase text-slate-400">Utilidad</p>
            <p className="text-sm font-bold tabular-nums text-emerald-700">
              +{formatMoney(totales.ganancia)}
            </p>
          </div>
        </div>
      </div>

      {/* Lista de transacciones */}
      <div className="rounded-xl border border-slate-200 bg-white">
        {ventasFiltradas.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No se encontraron ventas con esos filtros.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {ventasFiltradas.map((v) => (
              <div
                key={v.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-50/60 sm:px-5"
              >
                <div className="min-w-[210px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#0a2e63]">
                      {v.cantidad}× {v.productoNombre}
                    </span>
                    <span className="text-sm font-medium text-slate-700">
                      · {v.clienteNombre}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        v.metodoPago === 'fiado'
                          ? 'bg-amber-50 text-amber-800'
                          : v.metodoPago === 'transferencia'
                          ? 'bg-sky-50 text-[#0a2e63]'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {v.metodoPago}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {formatDateShort(v.fecha)} · {formatMoney(v.precioUnitario)} c/u
                    {v.nota ? ` · ${v.nota}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {v.metodoPago === 'fiado' && (
                    <div className="flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/70 p-1">
                      <button
                        type="button"
                        disabled={procesandoId === v.id}
                        onClick={() => handleMarcarCobrado(v, 'efectivo')}
                        className="rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-emerald-700 shadow-2xs hover:bg-emerald-50 disabled:opacity-50"
                      >
                        Cobrar Ef.
                      </button>
                      <button
                        type="button"
                        disabled={procesandoId === v.id}
                        onClick={() => handleMarcarCobrado(v, 'transferencia')}
                        className="rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-[#0a2e63] shadow-2xs hover:bg-sky-50 disabled:opacity-50"
                      >
                        Transf.
                      </button>
                    </div>
                  )}

                  <div className="text-right">
                    <p className="text-sm font-bold tabular-nums text-[#0a2e63]">
                      {formatMoney(v.totalVenta)}
                    </p>
                    <p className="text-xs font-semibold tabular-nums text-emerald-700">
                      +{formatMoney(v.ganancia)}
                    </p>
                  </div>

                  <div className="flex items-center gap-0.5 border-l border-slate-100 pl-2">
                    <button
                      type="button"
                      onClick={() => abrirEdicion(v)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-sky-50 hover:text-[#0a2e63]"
                      title="Editar transacción"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={procesandoId === v.id}
                      onClick={() => handleEliminarVenta(v)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                      title="Anular venta y devolver stock"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal de edición de transacción */}
      {editando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0a2e63]">Editar Transacción</h3>
              <button
                type="button"
                onClick={() => setEditando(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleGuardarEdicion} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-500">
                    Fecha y hora
                  </label>
                  <input
                    type="datetime-local"
                    value={editFecha}
                    onChange={(e) => setEditFecha(e.target.value)}
                    required
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500">
                    Cliente
                  </label>
                  <select
                    value={editClienteId}
                    onChange={(e) => setEditClienteId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
                  >
                    {data.clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500">
                  Producto
                </label>
                <select
                  value={editProductoId}
                  onChange={(e) => setEditProductoId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
                >
                  {data.productos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} (Stock: {p.stockActual} u.)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500">
                    Cantidad
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editCantidad}
                    onChange={(e) => setEditCantidad(Math.max(1, Number(e.target.value)))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-[#0a2e63] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500">
                    Precio unitario (Gs.)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editPrecio}
                    onChange={(e) => setEditPrecio(Math.max(0, Number(e.target.value)))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-[#0a2e63] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500">
                  Forma de pago
                </label>
                <div className="mt-1 grid grid-cols-3 gap-2">
                  {(['efectivo', 'transferencia', 'fiado'] as MetodoPago[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setEditPago(m)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition ${
                        editPago === m
                          ? 'border-[#0a2e63] bg-[#0a2e63] text-white'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500">Nota</label>
                <input
                  type="text"
                  value={editNota}
                  onChange={(e) => setEditNota(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-sm">
                <span>
                  Total: <strong className="text-[#0a2e63]">{formatMoney(totalEditado)}</strong>
                </span>
                <span className="font-semibold text-emerald-700">
                  Ganancia: +{formatMoney(gananciaEditada)}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditando(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="rounded-xl bg-[#0a2e63] px-4 py-2 text-sm font-bold text-white hover:bg-[#0f3d82] disabled:opacity-50"
                >
                  {guardando ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
