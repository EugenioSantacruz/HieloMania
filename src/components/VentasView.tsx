import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  UserPlus,
  ShoppingCart,
  Minus,
  Plus,
  Banknote,
  Landmark,
  Clock,
  AlertTriangle,
  Search,
  CalendarClock,
  RotateCcw,
  X,
} from 'lucide-react';
import type { DatosApp, MetodoPago } from '../types';
import { formatMoney, toLocalDateTimeInput } from '../utils/format';

interface VentasViewProps {
  data: DatosApp;
  onRegistrarVenta: (input: {
    clienteId: string;
    productoId: string;
    cantidad: number;
    precioUnitario: number;
    metodoPago: MetodoPago;
    fecha?: string;
    nota?: string;
  }) => Promise<void>;
  onCrearClienteRapido: (input: {
    nombre: string;
    telefono?: string;
    direccion?: string;
  }) => Promise<string>;
}

const CANTIDADES_RAPIDAS = [1, 2, 5, 10, 20, 30];

export function VentasView({
  data,
  onRegistrarVenta,
  onCrearClienteRapido,
}: VentasViewProps) {
  const [productoId, setProductoId] = useState(data.productos[0]?.id ?? '');
  const [clienteId, setClienteId] = useState(data.clientes[0]?.id ?? 'cli-consumidor-final');
  const [busquedaCliente, setBusquedaCliente] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [precioUnitario, setPrecioUnitario] = useState(
    data.productos[0]?.precioVentaSugerido ?? 0
  );
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('efectivo');
  const [mostrarOpcionales, setMostrarOpcionales] = useState(false);
  const [fecha, setFecha] = useState(() => toLocalDateTimeInput());
  const [nota, setNota] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [guardandoCliente, setGuardandoCliente] = useState(false);
  const [error, setError] = useState('');
  const [ventaConfirmada, setVentaConfirmada] = useState<{
    clienteNombre: string;
    productoNombre: string;
    cantidad: number;
    totalVenta: number;
    ganancia: number;
    metodoPago: MetodoPago;
    stockRestante: number;
  } | null>(null);

  // Registro rápido de cliente inline
  const [mostrarNuevoCliente, setMostrarNuevoCliente] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoTelefono, setNuevoTelefono] = useState('');
  const [nuevaDireccion, setNuevaDireccion] = useState('');

  const productoSeleccionado = data.productos.find((p) => p.id === productoId);
  const clienteSeleccionado = data.clientes.find((c) => c.id === clienteId);

  useEffect(() => {
    if (productoSeleccionado) {
      setPrecioUnitario(productoSeleccionado.precioVentaSugerido);
    }
  }, [productoId]);

  const clientesVisibles = useMemo(() => {
    const q = busquedaCliente.trim().toLowerCase();
    if (!q) return data.clientes.slice(0, 6);
    return data.clientes.filter((c) => c.nombre.toLowerCase().includes(q));
  }, [data.clientes, busquedaCliente]);

  const stockDisponible = productoSeleccionado?.stockActual ?? 0;
  const costoUnitario = productoSeleccionado?.costoUnitario ?? 0;
  const precioSugerido = productoSeleccionado?.precioVentaSugerido ?? 0;

  const totalVenta = cantidad * precioUnitario;
  const costoTotal = cantidad * costoUnitario;
  const gananciaEstimada = totalVenta - costoTotal;
  const stockRestante = stockDisponible - cantidad;

  const sinStockSuficiente = cantidad > stockDisponible || stockDisponible <= 0;
  const bajoCosto = precioUnitario < costoUnitario && costoUnitario > 0;
  const fiadoSinNombre = metodoPago === 'fiado' && clienteId === 'cli-consumidor-final';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardando) return;
    setError('');

    if (sinStockSuficiente) {
      setError(`Stock insuficiente: solo hay ${stockDisponible} bolsas disponibles.`);
      return;
    }

    setGuardando(true);
    try {
      const resumen = {
        clienteNombre: clienteSeleccionado?.nombre ?? 'Consumidor Final',
        productoNombre: productoSeleccionado?.nombre ?? 'Bolsa de Hielo 10 kg',
        cantidad,
        totalVenta,
        ganancia: gananciaEstimada,
        metodoPago,
        stockRestante,
      };

      await onRegistrarVenta({
        clienteId,
        productoId,
        cantidad,
        precioUnitario,
        metodoPago,
        fecha: mostrarOpcionales && fecha ? new Date(fecha).toISOString() : undefined,
        nota,
      });

      setCantidad(1);
      setFecha(toLocalDateTimeInput());
      setNota('');
      setMostrarOpcionales(false);
      setVentaConfirmada(resumen);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar la venta');
    } finally {
      setGuardando(false);
    }
  };

  const handleGuardarClienteRapido = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardandoCliente || !nuevoNombre.trim()) return;
    setGuardandoCliente(true);
    setError('');
    try {
      const id = await onCrearClienteRapido({
        nombre: nuevoNombre,
        telefono: nuevoTelefono,
        direccion: nuevaDireccion,
      });
      setClienteId(id);
      setBusquedaCliente('');
      setNuevoNombre('');
      setNuevoTelefono('');
      setNuevaDireccion('');
      setMostrarNuevoCliente(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el cliente');
    } finally {
      setGuardandoCliente(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-[#0a2e63]">Nueva Venta</h2>
          <p className="text-sm text-slate-500">
            Elegí el cliente, la cantidad y confirmá en un toque.
          </p>
        </div>
      </div>

      {data.productos.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {data.productos.map((p) => {
            const active = productoId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setProductoId(p.id)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-[#0a2e63] bg-[#0a2e63] text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                }`}
              >
                {p.nombre} ({p.stockActual} u.)
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-5 lg:grid-cols-12">
        {/* Columna izquierda: Carga ágil */}
        <div className="space-y-4 lg:col-span-7">
          {/* 1. Cliente */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                1. Cliente
              </span>
              <button
                type="button"
                onClick={() => setMostrarNuevoCliente((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0a2e63] hover:text-sky-600"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {mostrarNuevoCliente ? 'Cerrar' : '+ Nuevo cliente'}
              </button>
            </div>

            {data.clientes.length > 5 && (
              <div className="relative mt-2.5">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar cliente..."
                  value={busquedaCliente}
                  onChange={(e) => setBusquedaCliente(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs focus:border-[#0a2e63] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {clientesVisibles.map((c) => {
                const selected = clienteId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setClienteId(c.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'border-[#0a2e63] bg-[#0a2e63] text-white shadow-xs'
                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-sky-300 hover:bg-sky-50/60'
                    }`}
                  >
                    {c.nombre}
                  </button>
                );
              })}
            </div>

            {mostrarNuevoCliente && (
              <div className="mt-3 space-y-2.5 rounded-xl border border-sky-200 bg-sky-50/50 p-3.5">
                <p className="text-xs font-semibold text-[#0a2e63]">Alta rápida de cliente</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Nombre o apodo *"
                    value={nuevoNombre}
                    onChange={(e) => setNuevoNombre(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Teléfono (opcional)"
                    value={nuevoTelefono}
                    onChange={(e) => setNuevoTelefono(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Dirección (opcional)"
                    value={nuevaDireccion}
                    onChange={(e) => setNuevaDireccion(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="button"
                  disabled={guardandoCliente}
                  onClick={handleGuardarClienteRapido}
                  className="rounded-lg bg-[#0a2e63] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0f3d82] disabled:opacity-50"
                >
                  {guardandoCliente ? 'Guardando...' : 'Guardar y seleccionar'}
                </button>
              </div>
            )}
          </div>

          {/* 2. Cantidad y Precio */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                2. Cantidad y Precio
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  sinStockSuficiente
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-sky-50 text-[#0a2e63]'
                }`}
              >
                Disponibles: {stockDisponible} bolsas
              </span>
            </div>

            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {/* Stepper de cantidad */}
              <div>
                <label className="block text-xs font-medium text-slate-500">
                  {productoSeleccionado?.nombre ?? 'Cantidad'}
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                    disabled={cantidad <= 1}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={cantidad}
                    onChange={(e) => setCantidad(Math.max(1, Number(e.target.value)))}
                    className="h-11 w-full rounded-xl border border-slate-200 text-center text-lg font-bold text-[#0a2e63] focus:border-[#0a2e63] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setCantidad((c) => c + 1)}
                    disabled={cantidad >= stockDisponible}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CANTIDADES_RAPIDAS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCantidad(n)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        cantidad === n
                          ? 'border-[#0a2e63] bg-sky-50 text-[#0a2e63]'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              {/* Precio por bolsa */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-500">
                    Precio por bolsa (Gs.)
                  </label>
                  {precioUnitario !== precioSugerido && (
                    <button
                      type="button"
                      onClick={() => setPrecioUnitario(precioSugerido)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Sugerido ({formatMoney(precioSugerido)})
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min={0}
                  value={precioUnitario}
                  onChange={(e) => setPrecioUnitario(Math.max(0, Number(e.target.value)))}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3.5 text-lg font-bold text-[#0a2e63] focus:border-[#0a2e63] focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Tu costo: {formatMoney(costoUnitario)} / bolsa
                </p>
              </div>
            </div>

            {bajoCosto && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                Estás vendiendo por debajo de tu costo ({formatMoney(costoUnitario)}).
              </div>
            )}

            {sinStockSuficiente && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                No hay stock suficiente para {cantidad} bolsas (quedan {stockDisponible}).
              </div>
            )}
          </div>

          {/* 3. Forma de pago y opcionales */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              3. Forma de pago
            </span>

            <div className="mt-2.5 grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'efectivo', label: 'Efectivo', icon: Banknote },
                  { id: 'transferencia', label: 'Transferencia', icon: Landmark },
                  { id: 'fiado', label: 'Fiado', icon: Clock },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = metodoPago === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMetodoPago(id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-[#0a2e63] bg-[#0a2e63] text-white shadow-xs'
                        : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                );
              })}
            </div>

            {fiadoSinNombre && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                Para fiar conviene seleccionar o crear un cliente con nombre.
              </div>
            )}

            <div className="mt-3 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setMostrarOpcionales((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0a2e63]"
              >
                <CalendarClock className="h-3.5 w-3.5" />
                {mostrarOpcionales ? 'Ocultar fecha y nota' : '¿Cambiar fecha o agregar nota?'}
              </button>

              {mostrarOpcionales && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-500">
                      Fecha y hora
                    </label>
                    <input
                      type="datetime-local"
                      value={fecha}
                      onChange={(e) => setFecha(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-[#0a2e63] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500">
                      Nota (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: Entrega en despensa..."
                      value={nota}
                      onChange={(e) => setNota(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-[#0a2e63] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Columna derecha: Ticket / Resumen en vivo */}
        <div className="lg:col-span-5">
          <div className="sticky top-20 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#0a2e63]">Resumen de la venta</h3>

            <div className="mt-4 space-y-2.5 border-b border-dashed border-slate-200 pb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Producto</span>
                <span className="font-semibold text-slate-900">
                  {productoSeleccionado?.nombre ?? 'Bolsa de Hielo 10 kg'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cliente</span>
                <span className="font-semibold text-[#0a2e63]">
                  {clienteSeleccionado?.nombre ?? 'Consumidor Final'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Detalle</span>
                <span className="font-medium text-slate-700">
                  {cantidad} × {formatMoney(precioUnitario)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pago</span>
                <span className="font-medium capitalize text-slate-700">{metodoPago}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Stock tras venta</span>
                <span
                  className={`font-semibold ${
                    stockRestante < 0 ? 'text-rose-600' : 'text-slate-700'
                  }`}
                >
                  {stockDisponible} → {stockRestante} u.
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-end justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Total a cobrar</p>
                <p className="text-3xl font-extrabold tracking-tight text-[#0a2e63]">
                  {formatMoney(totalVenta)}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 px-3 py-1.5 text-right">
                <p className="text-[11px] font-medium text-emerald-700">Tu ganancia</p>
                <p className="text-sm font-bold text-emerald-700">
                  +{formatMoney(gananciaEstimada)}
                </p>
              </div>
            </div>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={guardando || sinStockSuficiente || cantidad <= 0}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0a2e63] px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0f3d82] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShoppingCart className="h-4 w-4" />
              {guardando ? 'Guardando venta...' : 'Confirmar Venta'}
            </button>
          </div>
        </div>
      </form>

      {/* Modal de confirmación de venta */}
      {ventaConfirmada && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setVentaConfirmada(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#0a2e63]">
                ¡Venta registrada!
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                El stock y tu ganancia ya se actualizaron.
              </p>
            </div>

            <div className="mt-5 space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Cliente</span>
                <span className="font-semibold text-slate-900">
                  {ventaConfirmada.clienteNombre}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cantidad</span>
                <span className="font-semibold text-slate-900">
                  {ventaConfirmada.cantidad} × {ventaConfirmada.productoNombre}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Forma de pago</span>
                <span className="font-semibold capitalize text-slate-900">
                  {ventaConfirmada.metodoPago}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2">
                <span className="font-semibold text-slate-700">Total cobrado</span>
                <span className="text-base font-extrabold text-[#0a2e63]">
                  {formatMoney(ventaConfirmada.totalVenta)}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-emerald-700">Ganancia neta</span>
                <span className="font-bold text-emerald-700">
                  +{formatMoney(ventaConfirmada.ganancia)}
                </span>
              </div>
            </div>

            <div
              className={`mt-3 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                ventaConfirmada.stockRestante <= 15
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-sky-200 bg-[#0a2e63]/5 text-[#0a2e63]'
              }`}
            >
              <span className="text-xs font-semibold">Stock disponible después de esta venta</span>
              <span className="text-base font-extrabold">
                {ventaConfirmada.stockRestante} u.
              </span>
            </div>

            <button
              type="button"
              onClick={() => setVentaConfirmada(null)}
              className="mt-5 w-full rounded-xl bg-[#0a2e63] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#0f3d82]"
            >
              Listo, seguir vendiendo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
