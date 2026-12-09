import { WifiOff, RotateCcw, LogOut, Snowflake } from 'lucide-react';

interface ConnectionErrorViewProps {
  mensaje: string;
  reintentando?: boolean;
  onReintentar: () => void;
  onLogout: () => void;
}

export function ConnectionErrorView({
  mensaje,
  reintentando = false,
  onReintentar,
  onLogout,
}: ConnectionErrorViewProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f4f8fc] p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-7 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#0a2e63] text-sky-300 shadow-xs">
          <Snowflake className="h-6 w-6" />
        </div>

        <div className="mx-auto mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <WifiOff className="h-6 w-6" />
        </div>

        <h2 className="mt-4 text-lg font-bold text-[#0a2e63]">
          No pudimos conectar
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">{mensaje}</p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={reintentando}
            onClick={onReintentar}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0a2e63] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f3d82] disabled:opacity-60"
          >
            <RotateCcw className={`h-4 w-4 ${reintentando ? 'animate-spin' : ''}`} />
            {reintentando ? 'Reintentando...' : 'Reintentar'}
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            Salir
          </button>
        </div>
      </div>
    </div>
  );
}
