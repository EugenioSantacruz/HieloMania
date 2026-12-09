import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  History,
  Package,
  Users,
  Snowflake,
  UserCircle2,
} from 'lucide-react';
import { dataService } from './services/dataService';
import { authService, getDisplayName } from './services/authService';
import type { DatosApp, MetodoPago } from './types';
import { LoginView } from './components/LoginView';
import { CuentaModal } from './components/CuentaModal';
import { DashboardView } from './components/DashboardView';
import { VentasView } from './components/VentasView';
import { HistorialView } from './components/HistorialView';
import { StockCostosView } from './components/StockCostosView';
import { ClientesView } from './components/ClientesView';
import { AppSkeleton } from './components/AppSkeleton';
import { ConnectionErrorView } from './components/ConnectionErrorView';

type Tab = 'dashboard' | 'ventas' | 'historial' | 'stock' | 'clientes';

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [usuario, setUsuario] = useState<string | null>(null);
  const [mostrarCuenta, setMostrarCuenta] = useState(false);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [data, setData] = useState<DatosApp | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reintentando, setReintentando] = useState(false);

  useEffect(() => {
    const unsubscribe = authService.onAuthChange((user) => {
      setUsuario(user ? getDisplayName(user) : null);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const cargarDatos = useCallback(async () => {
    setLoadError(null);
    setReintentando(true);
    try {
      const timeoutMs = 12000;
      const result = await Promise.race([
        dataService.obtenerTodo(),
        new Promise<never>((_, reject) =>
          setTimeout(
            () =>
              reject(
                new Error('La conexión tardó demasiado. Revisá tu internet e intentá nuevamente.')
              ),
            timeoutMs
          )
        ),
      ]);
      setData(result);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar los datos. Revisá tu conexión e intentá nuevamente.'
      );
    } finally {
      setReintentando(false);
    }
  }, []);

  useEffect(() => {
    if (usuario) {
      cargarDatos();
    } else {
      setData(null);
      setLoadError(null);
    }
  }, [usuario, cargarDatos]);

  if (!authReady) {
    return <AppSkeleton />;
  }

  if (!usuario) {
    return <LoginView onLoginSuccess={(u) => setUsuario(u)} />;
  }

  if (loadError && !data) {
    return (
      <ConnectionErrorView
        mensaje={loadError}
        reintentando={reintentando}
        onReintentar={cargarDatos}
        onLogout={async () => {
          await authService.logout();
          setData(null);
          setLoadError(null);
          setUsuario(null);
        }}
      />
    );
  }

  if (!data) {
    return <AppSkeleton />;
  }

  const handleRegistrarVenta = async (input: {
    clienteId: string;
    productoId: string;
    cantidad: number;
    precioUnitario: number;
    metodoPago: MetodoPago;
    fecha?: string;
    nota?: string;
  }) => {
    const updated = await dataService.registrarVenta(input);
    setData({ ...updated });
  };

  const handleEditarVenta = async (input: {
    ventaId: string;
    fecha: string;
    clienteId: string;
    productoId: string;
    cantidad: number;
    precioUnitario: number;
    metodoPago: MetodoPago;
    nota?: string;
  }) => {
    const updated = await dataService.editarVenta(input);
    setData({ ...updated });
  };

  const handleEliminarVenta = async (ventaId: string) => {
    const updated = await dataService.eliminarVenta(ventaId);
    setData({ ...updated });
  };

  const handleCrearClienteRapido = async (input: {
    nombre: string;
    telefono?: string;
    direccion?: string;
    nota?: string;
  }) => {
    const { data: updated, cliente } = await dataService.crearCliente(input);
    setData({ ...updated });
    return cliente.id;
  };

  const handleEditarCliente = async (input: {
    clienteId: string;
    nombre: string;
    telefono?: string;
    direccion?: string;
    nota?: string;
  }) => {
    const updated = await dataService.editarCliente(input);
    setData({ ...updated });
  };

  const handleEliminarCliente = async (clienteId: string) => {
    const updated = await dataService.eliminarCliente(clienteId);
    setData({ ...updated });
  };

  const handleAgregarStock = async (input: {
    productoId: string;
    cantidad: number;
    tipo: 'ingreso' | 'ajuste';
    nuevoCostoUnitario?: number;
    nota?: string;
  }) => {
    const updated = await dataService.agregarStock(input);
    setData({ ...updated });
  };

  const handleActualizarProducto = async (input: {
    productoId: string;
    nombre?: string;
    costoUnitario: number;
    precioVentaSugerido: number;
  }) => {
    const updated = await dataService.actualizarProducto(input);
    setData({ ...updated });
  };

  const handleCrearProducto = async (input: {
    nombre: string;
    stockInicial: number;
    costoUnitario: number;
    precioVentaSugerido: number;
  }) => {
    const updated = await dataService.crearProducto(input);
    setData({ ...updated });
  };

  const handleEliminarProducto = async (productoId: string) => {
    const updated = await dataService.eliminarProducto(productoId);
    setData({ ...updated });
  };

  const handleResetDemo = async () => {
    const updated = await dataService.resetearDemo();
    setData({ ...updated });
  };

  const handleVaciarDatos = async () => {
    const updated = await dataService.vaciarDatos();
    setData({ ...updated });
  };

  const handleExportarDatos = async () => {
    return dataService.exportarRespaldo();
  };

  const handleImportarDatos = async (jsonText: string) => {
    const updated = await dataService.importarRespaldo(jsonText);
    setData({ ...updated });
  };

  const handleLogout = async () => {
    await authService.logout();
    setMostrarCuenta(false);
    setData(null);
    setUsuario(null);
  };

  const navItems: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'ventas', label: 'Vender', icon: ShoppingCart },
    { id: 'historial', label: 'Historial', icon: History },
    { id: 'stock', label: 'Productos', icon: Package },
    { id: 'clientes', label: 'Clientes', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-[#f4f8fc] pb-20 lg:pb-8">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0a2e63] text-sky-300 shadow-xs">
              <Snowflake className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-base font-bold tracking-tight text-[#0a2e63]">
                  HieloMania
                </h1>
                <span className="rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-[#0a2e63]">
                  MONDAY
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Bolsa de Hielo 10 kg
              </p>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? 'bg-[#0a2e63] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#0a2e63]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setMostrarCuenta(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            title="Cuenta y configuración"
          >
            <UserCircle2 className="h-4 w-4 text-[#0a2e63]" />
            <span>{usuario}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        {tab === 'dashboard' && (
          <DashboardView
            data={data}
            onNuevaVenta={() => setTab('ventas')}
            onVerHistorial={() => setTab('historial')}
            onIrAStock={() => setTab('stock')}
            onIrASeccion={(t) => setTab(t)}
          />
        )}
        {tab === 'ventas' && (
          <VentasView
            data={data}
            onRegistrarVenta={handleRegistrarVenta}
            onCrearClienteRapido={handleCrearClienteRapido}
          />
        )}
        {tab === 'historial' && (
          <HistorialView
            data={data}
            onEditarVenta={handleEditarVenta}
            onEliminarVenta={handleEliminarVenta}
          />
        )}
        {tab === 'stock' && (
          <StockCostosView
            data={data}
            onAgregarStock={handleAgregarStock}
            onActualizarProducto={handleActualizarProducto}
            onCrearProducto={handleCrearProducto}
            onEliminarProducto={handleEliminarProducto}
          />
        )}
        {tab === 'clientes' && (
          <ClientesView
            data={data}
            onCrearCliente={handleCrearClienteRapido}
            onEditarCliente={handleEditarCliente}
            onEliminarCliente={handleEliminarCliente}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                active ? 'text-[#0a2e63]' : 'text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {mostrarCuenta && (
        <CuentaModal
          usuarioActual={usuario}
          onClose={() => setMostrarCuenta(false)}
          onUsuarioActualizado={(u) => setUsuario(u)}
          onResetDemo={handleResetDemo}
          onVaciarDatos={handleVaciarDatos}
          onExportarDatos={handleExportarDatos}
          onImportarDatos={handleImportarDatos}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}

export default App;
