import { useMemo, useState } from 'react';
import {
  Search,
  UserPlus,
  Phone,
  MapPin,
  CheckCircle2,
  X,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { Cliente, DatosApp } from '../types';
import { formatMoney } from '../utils/format';

interface ClientesViewProps {
  data: DatosApp;
  onCrearCliente: (input: {
    nombre: string;
    telefono?: string;
    direccion?: string;
    nota?: string;
  }) => Promise<unknown>;
  onEditarCliente: (input: {
    clienteId: string;
    nombre: string;
    telefono?: string;
    direccion?: string;
    nota?: string;
  }) => Promise<unknown>;
  onEliminarCliente: (clienteId: string) => Promise<unknown>;
}

export function ClientesView({
  data,
  onCrearCliente,
  onEditarCliente,
  onEliminarCliente,
}: ClientesViewProps) {
  const [busqueda, setBusqueda] = useState('');
  const [mostrarForm, setMostrarForm] = useState(false);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [nota, setNota] = useState('');
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editTelefono, setEditTelefono] = useState('');
  const [editDireccion, setEditDireccion] = useState('');
  const [editNota, setEditNota] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [exito, setExito] = useState('');
  const [error, setError] = useState('');

  const notify = (msg: string) => {
    setExito(msg);
    setTimeout(() => setExito(''), 3000);
  };

  const totalesPorCliente = useMemo(() => {
    const map = new Map<string, { compras: number; total: number; fiado: number }>();
    for (const v of data.ventas) {
      const prev = map.get(v.clienteId) ?? { compras: 0, total: 0, fiado: 0 };
      prev.compras += 1;
      prev.total += v.totalVenta;
      if (v.metodoPago === 'fiado') {
        prev.fiado += v.totalVenta;
      }
      map.set(v.clienteId, prev);
    }
    return map;
  }, [data.ventas]);

  const clientesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return data.clientes;
    return data.clientes.filter(
      (c) =>
        c.nombre.toLowerCase().includes(q) ||
        c.telefono?.toLowerCase().includes(q) ||
        c.direccion?.toLowerCase().includes(q)
    );
  }, [data.clientes, busqueda]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardando) return;
    setError('');
    setGuardando(true);
    try {
      await onCrearCliente({ nombre, telefono, direccion, nota });
      setNombre('');
      setTelefono('');
      setDireccion('');
      setNota('');
      setMostrarForm(false);
      notify('Cliente agregado correctamente.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar cliente');
    } finally {
      setGuardando(false);
    }
  };

  const abrirEdicion = (cliente: Cliente) => {
    setError('');
    setEditandoId(cliente.id);
    setEditNombre(cliente.nombre);
    setEditTelefono(cliente.telefono ?? '');
    setEditDireccion(cliente.direccion ?? '');
    setEditNota(cliente.nota ?? '');
  };

  const handleGuardarEdicion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editandoId || guardando) return;
    setError('');
    setGuardando(true);
    try {
      await onEditarCliente({
        clienteId: editandoId,
        nombre: editNombre,
        telefono: editTelefono,
        direccion: editDireccion,
        nota: editNota,
      });
      setEditandoId(null);
      notify('Cliente actualizado correctamente.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar cliente');
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (cliente: Cliente) => {
    if (guardando) return;
    setError('');
    if (!window.confirm(`¿Eliminar a "${cliente.nombre}"?`)) return;
    setGuardando(true);
    try {
      await onEliminarCliente(cliente.id);
      if (editandoId === cliente.id) setEditandoId(null);
      notify('Cliente eliminado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar cliente');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Cartera de Clientes
          </p>
          <h2 className="text-xl font-bold text-[#0a2e63]">Clientes</h2>
        </div>

        <button
          type="button"
          onClick={() => setMostrarForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0a2e63] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#0f3d82]"
        >
          {mostrarForm ? <X className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
          {mostrarForm ? 'Cerrar' : 'Nuevo cliente'}
        </button>
      </div>

      {exito && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          {exito}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Alta rápida desplegable */}
      {mostrarForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-xl border border-sky-200 bg-white p-5 shadow-xs"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-[#0a2e63]">
            Alta rápida de cliente
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              placeholder="Nombre o apodo *"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              autoFocus
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
            />
            <input
              type="text"
              placeholder="Teléfono / WhatsApp"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
            />
            <input
              type="text"
              placeholder="Dirección / Zona"
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
            />
            <input
              type="text"
              placeholder="Nota (opcional)"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setMostrarForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="rounded-xl bg-[#0a2e63] px-5 py-2 text-xs font-bold text-white hover:bg-[#0f3d82] disabled:opacity-50"
            >
              {guardando ? 'Guardando...' : 'Guardar cliente'}
            </button>
          </div>
        </form>
      )}

      {/* Buscador y listado */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nombre, teléfono o zona..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-sm focus:border-[#0a2e63] focus:bg-white focus:outline-none"
            />
          </div>
          <span className="text-xs font-semibold text-slate-400">
            {clientesFiltrados.length} clientes
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {clientesFiltrados.length === 0 && (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-semibold text-slate-600">
                No encontramos clientes con esa búsqueda
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Probá con otro nombre, teléfono o limpiá el filtro para ver todos.
              </p>
            </div>
          )}

          {clientesFiltrados.map((c) => {
            const stats = totalesPorCliente.get(c.id) ?? {
              compras: 0,
              total: 0,
              fiado: 0,
            };
            const esConsumidorFinal = c.id === 'cli-consumidor-final';
            const estaEditando = editandoId === c.id;

            if (estaEditando) {
              return (
                <form
                  key={c.id}
                  onSubmit={handleGuardarEdicion}
                  className="space-y-3 bg-sky-50/40 px-4 py-4 sm:px-5"
                >
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    <input
                      type="text"
                      placeholder="Nombre o apodo *"
                      value={editNombre}
                      onChange={(e) => setEditNombre(e.target.value)}
                      required
                      disabled={esConsumidorFinal}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
                    />
                    <input
                      type="text"
                      placeholder="Teléfono / WhatsApp"
                      value={editTelefono}
                      onChange={(e) => setEditTelefono(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Dirección / Zona"
                      value={editDireccion}
                      onChange={(e) => setEditDireccion(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Nota (opcional)"
                      value={editNota}
                      onChange={(e) => setEditNota(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0a2e63] focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditandoId(null)}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={guardando}
                      className="rounded-xl bg-[#0a2e63] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#0f3d82] disabled:opacity-50"
                    >
                      {guardando ? 'Guardando...' : 'Guardar cambios'}
                    </button>
                  </div>
                </form>
              );
            }

            return (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-50/60 sm:px-5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-[#0a2e63]">{c.nombre}</p>
                    {stats.fiado > 0 && (
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        Fiado: {formatMoney(stats.fiado)}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    {c.telefono && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3 text-slate-400" /> {c.telefono}
                      </span>
                    )}
                    {c.direccion && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-slate-400" /> {c.direccion}
                      </span>
                    )}
                    {c.nota && <span className="text-slate-400">· {c.nota}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-sm font-bold tabular-nums text-[#0a2e63]">
                      {formatMoney(stats.total)}
                    </p>
                    <p className="text-xs text-slate-400">{stats.compras} compras</p>
                  </div>

                  <div className="flex items-center gap-0.5 border-l border-slate-100 pl-2">
                    <button
                      type="button"
                      onClick={() => abrirEdicion(c)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-sky-50 hover:text-[#0a2e63]"
                      title="Editar cliente"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    {!esConsumidorFinal && (
                      <button
                        type="button"
                        onClick={() => handleEliminar(c)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Eliminar cliente"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
