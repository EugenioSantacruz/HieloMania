import { useRef, useState } from 'react';
import {
  X,
  KeyRound,
  RotateCcw,
  Trash2,
  LogOut,
  CheckCircle2,
  Download,
  Upload,
} from 'lucide-react';
import { authService } from '../services/authService';

interface CuentaModalProps {
  usuarioActual: string;
  onClose: () => void;
  onUsuarioActualizado: (nuevoUsuario: string) => void;
  onResetDemo: () => Promise<void>;
  onVaciarDatos: () => Promise<void>;
  onExportarDatos: () => Promise<string>;
  onImportarDatos: (jsonText: string) => Promise<void>;
  onLogout: () => void;
}

export function CuentaModal({
  usuarioActual,
  onClose,
  onUsuarioActualizado,
  onResetDemo,
  onVaciarDatos,
  onExportarDatos,
  onImportarDatos,
  onLogout,
}: CuentaModalProps) {
  const [nuevoUsuario, setNuevoUsuario] = useState(usuarioActual);
  const [passwordActual, setPasswordActual] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmarVaciar, setConfirmarVaciar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleGuardarCreds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardando) return;
    setError('');
    setMensaje('');
    setGuardando(true);

    try {
      const res = await authService.actualizarPerfilYPassword({
        passwordActual,
        nuevoNombre: nuevoUsuario,
        nuevaPassword: nuevaPassword || undefined,
      });

      if (!res.ok || !res.nombre) {
        setError(res.error ?? 'No se pudieron guardar los cambios');
        return;
      }

      onUsuarioActualizado(res.nombre);
      setPasswordActual('');
      setNuevaPassword('');
      setMensaje('Perfil y contraseña actualizados.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900">Cuenta y Datos</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {mensaje && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            {mensaje}
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleGuardarCreds} className="mt-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Modificar acceso
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-600">Usuario</label>
            <input
              type="text"
              value={nuevoUsuario}
              onChange={(e) => setNuevoUsuario(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Contraseña actual *
            </label>
            <input
              type="password"
              value={passwordActual}
              onChange={(e) => setPasswordActual(e.target.value)}
              required
              placeholder="Ingresá tu contraseña actual"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Nueva contraseña (opcional)
            </label>
            <input
              type="password"
              value={nuevaPassword}
              onChange={(e) => setNuevaPassword(e.target.value)}
              placeholder="Dejar vacío para mantener la actual"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={guardando}
            className="w-full rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            {guardando ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </form>

        {/* Gestión de datos en la nube */}
        <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Datos en la nube (Firestore)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={async () => {
                await onResetDemo();
                setMensaje('Datos de ejemplo restaurados.');
                setConfirmarVaciar(false);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar demo
            </button>

            {!confirmarVaciar ? (
              <button
                type="button"
                onClick={() => setConfirmarVaciar(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Empezar de cero
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await onVaciarDatos();
                  setConfirmarVaciar(false);
                  setMensaje('Datos vaciados. ¡Listo para empezar de cero!');
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Confirmar vaciar
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={async () => {
                setError('');
                try {
                  const json = await onExportarDatos();
                  const blob = new Blob([json], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  const fecha = new Date().toISOString().slice(0, 10);
                  a.href = url;
                  a.download = `hielomania-respaldo-${fecha}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                  setMensaje('Respaldo descargado correctamente.');
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : 'No se pudo exportar el respaldo'
                  );
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50/50 px-3 py-2 text-xs font-semibold text-[#0a2e63] hover:bg-sky-50"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar respaldo
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Importar respaldo
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                setError('');
                setMensaje('');
                try {
                  const text = await file.text();
                  await onImportarDatos(text);
                  setConfirmarVaciar(false);
                  setMensaje('Respaldo importado correctamente.');
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : 'No se pudo importar el respaldo'
                  );
                }
              }}
            />
          </div>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
