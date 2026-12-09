import { useState } from 'react';
import { Snowflake, Eye, EyeOff, LogIn } from 'lucide-react';
import { authService, getDisplayName } from '../services/authService';

interface LoginViewProps {
  onLoginSuccess: (usuario: string) => void;
}

export function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPass, setMostrarPass] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cargando) return;
    setError('');
    setCargando(true);
    try {
      const res = await authService.login(email, password);
      if (!res.ok || !res.user) {
        setError(res.error ?? 'Error al iniciar sesión');
        return;
      }
      onLoginSuccess(getDisplayName(res.user));
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f4f8fc] p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200/90 bg-white p-7 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0a2e63] text-sky-300 shadow-xs">
            <Snowflake className="h-6 w-6" />
          </div>
          <div className="mt-4 flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#0a2e63]">
              HieloMania
            </h1>
            <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold tracking-wide text-[#0a2e63]">
              MONDAY
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            Ingresá a tu panel de ventas y stock
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-center text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Correo electrónico
            </label>
            <input
              type="email"
              autoComplete="email"
              placeholder="tu@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-[#0a2e63] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Contraseña
            </label>
            <div className="relative mt-1.5">
              <input
                type={mostrarPass ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-3.5 pr-10 text-sm text-slate-900 transition focus:border-[#0a2e63] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setMostrarPass((v) => !v)}
                className="absolute right-2.5 top-2.5 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                tabIndex={-1}
              >
                {mostrarPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0a2e63] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f3d82] active:scale-[0.99] disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {cargando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}
