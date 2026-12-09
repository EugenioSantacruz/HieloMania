import { useEffect, useState } from 'react';
import {
  PackagePlus,
  PlusCircle,
  Save,
  CheckCircle2,
  ArrowUpDown,
  Trash2,
} from 'lucide-react';
import type { DatosApp } from '../types';
import { formatDateShort, formatMoney } from '../utils/format';

interface StockCostosViewProps {
  data: DatosApp;
  onAgregarStock: (input: {
    productoId: string;
    cantidad: number;
    tipo: 'ingreso' | 'ajuste';
    nuevoCostoUnitario?: number;
    nota?: string;
  }) => Promise<void>;
  onActualizarProducto: (input: {
    productoId: string;
    nombre?: string;
    costoUnitario: number;
    precioVentaSugerido: number;
  }) => Promise<void>;
  onCrearProducto: (input: {
    nombre: string;
    stockInicial: number;
    costoUnitario: number;
    precioVentaSugerido: number;
  }) => Promise<void>;
  onEliminarProducto: (productoId: string) => Promise<void>;
}

export function StockCostosView({
  data,
  onAgregarStock,
  onActualizarProducto,
  onCrearProducto,
  onEliminarProducto,
}: StockCostosViewProps) {
  const [productoId, setProductoId] = useState(data.productos[0]?.id ?? '');
  const [tipo, setTipo] = useState<'ingreso' | 'ajuste'>('ingreso');
  const [cantidad, setCantidad] = useState(10);
  const [nuevoCosto, setNuevoCosto] = useState('');
  const [nota, setNota] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  // Edición de nombre, costo y precio por producto
  const [editProds, setEditProds] = useState<
    Record<string, { nombre: string; costo: number; precio: number }>
  >({});

  useEffect(() => {
    setEditProds({});
    if (!data.productos.some((p) => p.id === productoId)) {
      setProductoId(data.productos[0]?.id ?? '');
    }
  }, [data.productos, productoId]);

  // Nuevo producto
  const [mostrarNuevoProd, setMostrarNuevoProd] = useState(false);
  const [prodNombre, setProdNombre] = useState('');
  const [prodStock, setProdStock] = useState(0);
  const [prodCosto, setProdCosto] = useState(0);
  const [prodPrecio, setProdPrecio] = useState(0);
  const [guardando, setGuardando] = useState(false);

  const notify = (msg: string) => {
    setError('');
    setMensaje(msg);
    setTimeout(() => setMensaje(''), 3000);
  };

  const handleMovimiento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardando) return;
    setGuardando(true);
    try {
      await onAgregarStock({
        productoId,
        cantidad,
        tipo,
        nuevoCostoUnitario: nuevoCosto !== '' ? Number(nuevoCosto) : undefined,
        nota,
      });
      setNota('');
      setNuevoCosto('');
      notify('Stock actualizado correctamente.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar stock');
    } finally {
      setGuardando(false);
    }
  };

  const handleGuardarProducto = async (
    id: string,
    defaultNombre: string,
    defaultCosto: number,
    defaultPrecio: number
  ) => {
    if (guardando) return;
    const vals = editProds[id] ?? {
      nombre: defaultNombre,
      costo: defaultCosto,
      precio: defaultPrecio,
    };
    setGuardando(true);
    try {
      await onActualizarProducto({
        productoId: id,
        nombre: vals.nombre,
        costoUnitario: vals.costo,
        precioVentaSugerido: vals.precio,
      });
      notify('Producto actualizado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar producto');
    } finally {
      setGuardando(false);
    }
  };

  const handleCrearFormato = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardando) return;
    setGuardando(true);
    try {
      await onCrearProducto({
        nombre: prodNombre,
        stockInicial: prodStock,
        costoUnitario: prodCosto,
        precioVentaSugerido: prodPrecio,
      });
      setProdNombre('');
      setProdStock(0);
      setProdCosto(0);
      setProdPrecio(0);
      setMostrarNuevoProd(false);
      notify('Nuevo producto agregado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear producto');
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (id: string, nombre: string) => {
    if (guardando) return;
    if (!window.confirm(`¿Eliminar el producto "${nombre}"?`)) return;
    setGuardando(true);
    try {
      await onEliminarProducto(id);
      if (productoId === id && data.productos.length > 1) {
        const next = data.productos.find((p) => p.id !== id);
        if (next) setProductoId(next.id);
      }
      notify('Producto eliminado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-[#0a2e63]">Productos, Stock y Costos</h2>
          <p className="text-sm text-slate-500">
            Administrá tus productos, stock disponible, costos y precios de venta.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMostrarNuevoProd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0a2e63] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0f3d82]"
        >
          <PlusCircle className="h-4 w-4" />
          {mostrarNuevoProd ? 'Cerrar' : 'Agregar producto'}
        </button>
      </div>

      {mensaje && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          {mensaje}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {mostrarNuevoProd && (
        <form
          onSubmit={handleCrearFormato}
          className="space-y-3 rounded-2xl border border-sky-200 bg-white p-4 shadow-xs"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-[#0a2e63]">
            Nuevo producto
          </p>
          <div className="grid gap-3 sm:grid-cols-5">
            <input
              type="text"
              placeholder="Nombre (ej. Bolsa 5 kg, Escama) *"
              value={prodNombre}
              onChange={(e) => setProdNombre(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2 focus:border-[#0a2e63] focus:outline-none"
              required
            />
            <input
              type="number"
              min={0}
              placeholder="Stock inicial"
              value={prodStock || ''}
              onChange={(e) => setProdStock(Number(e.target.value))}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
            />
            <input
              type="number"
              min={0}
              placeholder="Costo (Gs.)"
              value={prodCosto || ''}
              onChange={(e) => setProdCosto(Number(e.target.value))}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                placeholder="Venta (Gs.)"
                value={prodPrecio || ''}
                onChange={(e) => setProdPrecio(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
              />
              <button
                type="submit"
                disabled={guardando}
                className="rounded-xl bg-[#0a2e63] px-4 py-2 text-xs font-bold text-white hover:bg-[#0f3d82] disabled:opacity-50"
              >
                {guardando ? '...' : 'Crear'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tarjetas de productos */}
      <div className="grid gap-4 md:grid-cols-3">
        {data.productos.map((prod) => {
          const currentEdit = editProds[prod.id] ?? {
            nombre: prod.nombre,
            costo: prod.costoUnitario,
            precio: prod.precioVentaSugerido,
          };
          const margenUnit = currentEdit.precio - currentEdit.costo;
          const hayCambios =
            currentEdit.nombre.trim() !== prod.nombre ||
            currentEdit.costo !== prod.costoUnitario ||
            currentEdit.precio !== prod.precioVentaSugerido;

          return (
            <div
              key={prod.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={currentEdit.nombre}
                    onChange={(e) =>
                      setEditProds((prev) => ({
                        ...prev,
                        [prod.id]: { ...currentEdit, nombre: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-bold text-[#0a2e63] hover:border-slate-200 focus:border-[#0a2e63] focus:bg-white focus:outline-none"
                  />
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      prod.stockActual <= 15
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-[#0a2e63] text-white'
                    }`}
                  >
                    {prod.stockActual} u.
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-1.5 rounded-xl bg-slate-50 p-2">
                  <span className="text-[11px] font-semibold text-slate-500">Carga rápida:</span>
                  <div className="flex gap-1">
                    {[10, 25, 50].map((cant) => (
                      <button
                        key={cant}
                        type="button"
                        disabled={guardando}
                        onClick={async () => {
                          if (guardando) return;
                          setGuardando(true);
                          try {
                            await onAgregarStock({
                              productoId: prod.id,
                              cantidad: cant,
                              tipo: 'ingreso',
                              nota: `Ingreso rápido +${cant}`,
                            });
                            notify(`+${cant} u. agregadas a ${prod.nombre}`);
                          } catch (err) {
                            setError(
                              err instanceof Error ? err.message : 'No se pudo cargar el stock'
                            );
                          } finally {
                            setGuardando(false);
                          }
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-[#0a2e63] transition hover:border-[#0a2e63] hover:bg-[#0a2e63] hover:text-white disabled:opacity-50"
                      >
                        +{cant}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-400">
                      Costo (Gs.)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={currentEdit.costo}
                      onChange={(e) =>
                        setEditProds((prev) => ({
                          ...prev,
                          [prod.id]: {
                            ...currentEdit,
                            costo: Math.max(0, Number(e.target.value)),
                          },
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-sm font-semibold text-slate-900 focus:border-[#0a2e63] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-400">
                      Venta (Gs.)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={currentEdit.precio}
                      onChange={(e) =>
                        setEditProds((prev) => ({
                          ...prev,
                          [prod.id]: {
                            ...currentEdit,
                            precio: Math.max(0, Number(e.target.value)),
                          },
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-sm font-semibold text-slate-900 focus:border-[#0a2e63] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs font-semibold text-emerald-700">
                  Margen: {formatMoney(margenUnit)}/u.
                </span>
                <div className="flex items-center gap-1.5">
                  {data.productos.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleEliminar(prod.id, prod.nombre)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Eliminar producto"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={guardando}
                    onClick={() =>
                      handleGuardarProducto(
                        prod.id,
                        prod.nombre,
                        prod.costoUnitario,
                        prod.precioVentaSugerido
                      )
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white transition disabled:opacity-50 ${
                      hayCambios
                        ? 'bg-[#0a2e63] hover:bg-[#0f3d82]'
                        : 'bg-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <Save className="h-3.5 w-3.5" />
                    {hayCambios ? 'Guardar cambios' : 'Guardar'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Formulario de ingreso / ajuste de stock */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleMovimiento}
          className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center gap-2">
            <PackagePlus className="h-5 w-5 text-[#0a2e63]" />
            <h3 className="text-sm font-bold text-[#0a2e63]">Ingresar o ajustar stock</h3>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTipo('ingreso')}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                tipo === 'ingreso'
                  ? 'border-[#0a2e63] bg-[#0a2e63] text-white'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              + Ingreso / Producción
            </button>
            <button
              type="button"
              onClick={() => setTipo('ajuste')}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                tipo === 'ajuste'
                  ? 'border-amber-600 bg-amber-50 text-amber-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              ± Ajuste / Merma
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-500">Producto</label>
              <select
                value={productoId}
                onChange={(e) => setProductoId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
              >
                {data.productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500">
                Cantidad {tipo === 'ajuste' ? '(negativo resta)' : ''}
              </label>
              <input
                type="number"
                value={cantidad}
                onChange={(e) => setCantidad(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-[#0a2e63] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-500">
                Actualizar costo (opcional)
              </label>
              <input
                type="number"
                min={0}
                placeholder="Dejar vacío para mantener"
                value={nuevoCosto}
                onChange={(e) => setNuevoCosto(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500">
                Nota (opcional)
              </label>
              <input
                type="text"
                placeholder="Ej: Carga del día, bolsa rota..."
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={guardando}
            className="w-full rounded-xl bg-[#0a2e63] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0f3d82] disabled:opacity-50"
          >
            {guardando ? 'Guardando...' : 'Guardar movimiento'}
          </button>
        </form>

        {/* Historial reciente de movimientos */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-4 w-4 text-slate-500" />
            <h3 className="text-sm font-bold text-[#0a2e63]">Últimos movimientos de stock</h3>
          </div>

          <div className="mt-3 max-h-72 divide-y divide-slate-100 overflow-y-auto">
            {data.movimientos.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">Sin movimientos registrados.</p>
            ) : (
              data.movimientos.slice(0, 20).map((m) => (
                <div key={m.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-800">{m.productoNombre}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateShort(m.fecha)} · {m.nota || m.tipo}
                    </p>
                  </div>
                  <span
                    className={`font-bold ${
                      m.cantidad > 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
