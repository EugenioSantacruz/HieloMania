import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  ArrowRight,
  AlertTriangle,
  Wallet,
  TrendingUp,
  TrendingDown,
  HelpCircle,
} from 'lucide-react';
import type { DatosApp, MetodoPago } from '../types';
import {
  formatDateShort,
  formatMoney,
  getPeriodRange,
  toLocalDateKey,
  type Periodo,
} from '../utils/format';
import { GuiaTourModal } from './GuiaTourModal';

interface DashboardViewProps {
  data: DatosApp;
  onNuevaVenta: () => void;
  onVerHistorial: () => void;
  onIrAStock: () => void;
  onIrASeccion?: (tab: 'dashboard' | 'ventas' | 'historial' | 'stock' | 'clientes') => void;
}

const DIAS_SEMANA_CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const ORDEN_LUN_DOM = [1, 2, 3, 4, 5, 6, 0];

function calcDeltaPct(actual: number, anterior: number): number | null {
  if (anterior <= 0) return null;
  return Math.round(((actual - anterior) / anterior) * 100);
}

export function DashboardView({
  data,
  onNuevaVenta,
  onVerHistorial,
  onIrAStock,
  onIrASeccion,
}: DashboardViewProps) {
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const [offset, setOffset] = useState(0);
  const [mostrarGuia, setMostrarGuia] = useState(false);

  const esPrimerUso = data.ventas.length === 0 && data.movimientos.length === 0;

  useEffect(() => {
    const yaVioGuia = localStorage.getItem('hielomania_guia_vista_v1') === '1';
    if (esPrimerUso && !yaVioGuia) {
      setMostrarGuia(true);
      localStorage.setItem('hielomania_guia_vista_v1', '1');
    }
  }, [esPrimerUso]);

  const cerrarGuia = () => {
    localStorage.setItem('hielomania_guia_vista_v1', '1');
    setMostrarGuia(false);
  };

  const refDate = useMemo(() => {
    const d = new Date();
    if (periodo === 'dia') d.setDate(d.getDate() + offset);
    else if (periodo === 'semana') d.setDate(d.getDate() + offset * 7);
    else d.setMonth(d.getMonth() + offset);
    return d;
  }, [periodo, offset]);

  const prevRefDate = useMemo(() => {
    const d = new Date(refDate);
    if (periodo === 'dia') d.setDate(d.getDate() - 1);
    else if (periodo === 'semana') d.setDate(d.getDate() - 7);
    else d.setMonth(d.getMonth() - 1);
    return d;
  }, [periodo, refDate]);

  const { start, end, label } = useMemo(() => getPeriodRange(periodo, refDate), [periodo, refDate]);
  const prevRange = useMemo(() => getPeriodRange(periodo, prevRefDate), [periodo, prevRefDate]);

  const ventasFiltradas = useMemo(() => {
    return data.ventas.filter((v) => {
      const f = new Date(v.fecha);
      return f >= start && f <= end;
    });
  }, [data.ventas, start, end]);

  const ventasPrevias = useMemo(() => {
    return data.ventas.filter((v) => {
      const f = new Date(v.fecha);
      return f >= prevRange.start && f <= prevRange.end;
    });
  }, [data.ventas, prevRange]);

  const resumen = useMemo(() => {
    let totalVentas = 0;
    let totalGanancia = 0;
    let unidadesVendidas = 0;
    const porMetodo: Record<MetodoPago, number> = {
      efectivo: 0,
      transferencia: 0,
      fiado: 0,
    };

    for (const v of ventasFiltradas) {
      totalVentas += v.totalVenta;
      totalGanancia += v.ganancia;
      unidadesVendidas += v.cantidad;
      porMetodo[v.metodoPago] += v.totalVenta;
    }

    let prevVentas = 0;
    let prevGanancia = 0;
    let prevUnidades = 0;
    for (const v of ventasPrevias) {
      prevVentas += v.totalVenta;
      prevGanancia += v.ganancia;
      prevUnidades += v.cantidad;
    }

    const stockTotal = data.productos.reduce((acc, p) => acc + p.stockActual, 0);
    const costoInventario = data.productos.reduce(
      (acc, p) => acc + p.stockActual * p.costoUnitario,
      0
    );
    const margen = totalVentas > 0 ? Math.round((totalGanancia / totalVentas) * 100) : 0;
    const ticketPromedio =
      ventasFiltradas.length > 0 ? Math.round(totalVentas / ventasFiltradas.length) : 0;

    return {
      totalVentas,
      totalGanancia,
      unidadesVendidas,
      stockTotal,
      costoInventario,
      margen,
      ticketPromedio,
      porMetodo,
      deltaVentas: calcDeltaPct(totalVentas, prevVentas),
      deltaGanancia: calcDeltaPct(totalGanancia, prevGanancia),
      deltaUnidades: calcDeltaPct(unidadesVendidas, prevUnidades),
    };
  }, [ventasFiltradas, ventasPrevias, data.productos]);

  const stockBajo = useMemo(
    () => (esPrimerUso ? [] : data.productos.filter((p) => p.stockActual <= 15)),
    [data.productos, esPrimerUso]
  );

  const fiadosGlobales = useMemo(() => {
    const pendientes = data.ventas.filter((v) => v.metodoPago === 'fiado');
    const total = pendientes.reduce((acc, v) => acc + v.totalVenta, 0);
    return { cantidad: pendientes.length, total };
  }, [data.ventas]);

  const actividadPorDia = useMemo(() => {
    if (periodo === 'dia') return [];

    const map = new Map<
      string,
      { key: string; fecha: Date; label: string; ventas: number; ganancia: number; unidades: number }
    >();

    if (periodo === 'semana') {
      for (let i = 0; i < 7; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const key = toLocalDateKey(d.toISOString());
        map.set(key, {
          key,
          fecha: d,
          label: `${DIAS_SEMANA_CORTO[d.getDay()]} ${d.getDate()}`,
          ventas: 0,
          ganancia: 0,
          unidades: 0,
        });
      }
    }

    for (const v of ventasFiltradas) {
      const key = toLocalDateKey(v.fecha);
      const d = new Date(v.fecha);
      const existing = map.get(key) ?? {
        key,
        fecha: d,
        label: `${DIAS_SEMANA_CORTO[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`,
        ventas: 0,
        ganancia: 0,
        unidades: 0,
      };
      existing.ventas += v.totalVenta;
      existing.ganancia += v.ganancia;
      existing.unidades += v.cantidad;
      map.set(key, existing);
    }

    return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [periodo, start, ventasFiltradas]);

  const maxDiaVentas = useMemo(
    () => Math.max(1, ...actividadPorDia.map((d) => d.ventas)),
    [actividadPorDia]
  );

  const mejorDia = useMemo(() => {
    const conVentas = actividadPorDia.filter((d) => d.ventas > 0);
    if (conVentas.length === 0) return null;
    return conVentas.reduce((best, curr) => (curr.ventas > best.ventas ? curr : best));
  }, [actividadPorDia]);

  const patronSemanal = useMemo(() => {
    const totales = ORDEN_LUN_DOM.map((dayIdx) => ({
      dayIdx,
      nombre: DIAS_SEMANA_CORTO[dayIdx],
      ventas: 0,
      unidades: 0,
    }));

    for (const v of data.ventas) {
      const d = new Date(v.fecha).getDay();
      const target = totales.find((t) => t.dayIdx === d);
      if (target) {
        target.ventas += v.totalVenta;
        target.unidades += v.cantidad;
      }
    }
    return totales;
  }, [data.ventas]);

  const maxPatronSemanal = useMemo(
    () => Math.max(1, ...patronSemanal.map((d) => d.ventas)),
    [patronSemanal]
  );

  const diaMasFuerteHistorico = useMemo(() => {
    const conVentas = patronSemanal.filter((d) => d.ventas > 0);
    if (conVentas.length === 0) return null;
    return conVentas.reduce((best, curr) => (curr.ventas > best.ventas ? curr : best));
  }, [patronSemanal]);

  const topClientes = useMemo(() => {
    const map = new Map<string, { nombre: string; compras: number; unidades: number; total: number }>();
    for (const v of ventasFiltradas) {
      const prev = map.get(v.clienteId) ?? {
        nombre: v.clienteNombre,
        compras: 0,
        unidades: 0,
        total: 0,
      };
      prev.compras += 1;
      prev.unidades += v.cantidad;
      prev.total += v.totalVenta;
      map.set(v.clienteId, prev);
    }
    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 4);
  }, [ventasFiltradas]);

  const porProducto = useMemo(() => {
    const map = new Map<string, { nombre: string; cantidad: number; ventas: number; ganancia: number }>();
    for (const v of ventasFiltradas) {
      const prev = map.get(v.productoId) ?? {
        nombre: v.productoNombre,
        cantidad: 0,
        ventas: 0,
        ganancia: 0,
      };
      prev.cantidad += v.cantidad;
      prev.ventas += v.totalVenta;
      prev.ganancia += v.ganancia;
      map.set(v.productoId, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.ventas - a.ventas);
  }, [ventasFiltradas]);

  const maxVentasProd = useMemo(
    () => Math.max(1, ...porProducto.map((p) => p.ventas)),
    [porProducto]
  );

  const handlePeriodoChange = (nuevo: Periodo) => {
    setPeriodo(nuevo);
    setOffset(0);
  };

  const handleIrADia = (fecha: Date) => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const target = new Date(fecha);
    target.setHours(0, 0, 0, 0);
    const diffDays = Math.round((target.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
    setPeriodo('dia');
    setOffset(diffDays);
  };

  const renderDelta = (delta: number | null) => {
    if (delta === null) return null;
    const positive = delta >= 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
          positive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
        }`}
      >
        {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
        {positive ? `+${delta}%` : `${delta}%`}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Encabezado Ejecutivo */}
      <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Panel de Control
          </p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
            <h2 className="text-xl font-bold tracking-tight text-[#0a2e63]">
              Resumen Ejecutivo
            </h2>
            <span className="text-xs font-medium text-slate-500">· {label}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            {(['dia', 'semana', 'mes'] as Periodo[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handlePeriodoChange(p)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  periodo === p
                    ? 'bg-[#0a2e63] text-white'
                    : 'text-slate-600 hover:text-[#0a2e63]'
                }`}
              >
                {p === 'dia' ? 'Día' : p === 'semana' ? 'Semana' : 'Mes'}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setOffset((o) => o - 1)}
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              title="Período anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setOffset(0)}
              className="px-2.5 text-xs font-semibold text-[#0a2e63] hover:text-sky-600"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => setOffset((o) => o + 1)}
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              title="Período siguiente"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="hidden h-6 w-px bg-slate-200 sm:block" />

          <button
            type="button"
            onClick={() => setMostrarGuia(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0a2e63] transition hover:bg-slate-50"
            title="Recorrido por las secciones"
          >
            <HelpCircle className="h-4 w-4 text-sky-600" />
            Ver guía
          </button>

          <button
            type="button"
            onClick={onNuevaVenta}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0a2e63] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0f3d82] active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" />
            Registrar Venta
          </button>
        </div>
      </div>

      {/* Guía de primeros pasos cuando el negocio recién arranca */}
      {esPrimerUso && (
        <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-block rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#0a2e63]">
                Primeros pasos
              </span>
              <h3 className="mt-1.5 text-base font-bold text-[#0a2e63]">
                ¡Bienvenido a HieloMania! Configurá tu negocio en 3 pasos
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Todavía no tenés stock ni ventas registradas. Seguí este orden para empezar:
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setMostrarGuia(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2 text-xs font-bold text-[#0a2e63] transition hover:bg-sky-100/70"
              >
                <HelpCircle className="h-3.5 w-3.5 text-sky-600" />
                Hacer un paseíto
              </button>
              <button
                type="button"
                onClick={onIrAStock}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0a2e63] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#0f3d82]"
              >
                1. Ir a Productos
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onNuevaVenta}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0a2e63] transition hover:bg-slate-50"
              >
                Ir a Vender
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
              <p className="text-xs font-bold text-[#0a2e63]">1. Definí costo y precio</p>
              <p className="mt-1 text-xs text-slate-500">
                En <strong>Productos</strong>, cargá cuánto te cuesta producir o comprar cada bolsa y a qué precio la vendés en Gs.
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
              <p className="text-xs font-bold text-[#0a2e63]">2. Cargá tu stock inicial</p>
              <p className="mt-1 text-xs text-slate-500">
                Usá los botones rápidos (<strong>+10</strong>, <strong>+25</strong>, <strong>+50</strong>) o registrá un ingreso manual en Productos.
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
              <p className="text-xs font-bold text-[#0a2e63]">3. Registrá tu primera venta</p>
              <p className="mt-1 text-xs text-slate-500">
                Desde <strong>Vender</strong>, elegí cliente, cantidad y si fue efectivo, transferencia o fiado.
              </p>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-slate-400">
            Tip: si querés ver el sistema con datos de ejemplo primero, abrí tu usuario arriba a la derecha y tocá <strong>Restaurar demo</strong>.
          </p>
        </div>
      )}

      {/* Alertas operativas sobrias */}
      {(stockBajo.length > 0 || fiadosGlobales.cantidad > 0) && (
        <div
          className={`grid gap-3 ${
            stockBajo.length > 0 && fiadosGlobales.cantidad > 0 ? 'sm:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {stockBajo.length > 0 && (
            <button
              type="button"
              onClick={onIrAStock}
              className="flex items-center justify-between rounded-xl border border-slate-200 border-l-4 border-l-rose-600 bg-white px-4 py-3 text-left transition hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                <div>
                  <p className="text-xs font-bold text-slate-900">Alerta de inventario bajo</p>
                  <p className="text-xs text-slate-500">
                    {stockBajo.map((p) => `${p.nombre}: ${p.stockActual} u.`).join(' · ')}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          )}

          {fiadosGlobales.cantidad > 0 && (
            <button
              type="button"
              onClick={onVerHistorial}
              className="flex items-center justify-between rounded-xl border border-slate-200 border-l-4 border-l-amber-500 bg-white px-4 py-3 text-left transition hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <Wallet className="h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Cuentas por cobrar ({fiadosGlobales.cantidad})
                  </p>
                  <p className="text-xs text-slate-500">
                    Saldo pendiente:{' '}
                    <span className="font-semibold text-slate-800">
                      {formatMoney(fiadosGlobales.total)}
                    </span>
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          )}
        </div>
      )}

      {/* KPI Strip Empresarial */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Facturación
            </span>
            {renderDelta(resumen.deltaVentas)}
          </div>
          <p className="mt-2 text-xl font-bold tabular-nums text-[#0a2e63] sm:text-2xl">
            {formatMoney(resumen.totalVentas)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {ventasFiltradas.length} op. · Prom. {formatMoney(resumen.ticketPromedio)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Utilidad Neta
            </span>
            {renderDelta(resumen.deltaGanancia)}
          </div>
          <p className="mt-2 text-xl font-bold tabular-nums text-emerald-700 sm:text-2xl">
            {formatMoney(resumen.totalGanancia)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Margen bruto <span className="font-semibold text-slate-700">{resumen.margen}%</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Volumen
            </span>
            {renderDelta(resumen.deltaUnidades)}
          </div>
          <p className="mt-2 text-xl font-bold tabular-nums text-[#0a2e63] sm:text-2xl">
            {resumen.unidadesVendidas}{' '}
            <span className="text-sm font-medium text-slate-400">u.</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">unidades despachadas</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Inventario
            </span>
            <span className="shrink-0 whitespace-nowrap rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
              {data.productos.length === 1 ? '10 kg' : `${data.productos.length} prod.`}
            </span>
          </div>
          <p className="mt-2 text-xl font-bold tabular-nums text-[#0a2e63] sm:text-2xl">
            {resumen.stockTotal}{' '}
            <span className="text-sm font-medium text-slate-400">u.</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Capital: {formatMoney(resumen.costoInventario)}
          </p>
        </div>
      </div>

      {/* Gráficos de análisis */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          {periodo !== 'dia' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0a2e63]">Desempeño diario</h3>
                  <p className="text-xs text-slate-400">
                    Seleccioná un día para inspeccionar su detalle
                  </p>
                </div>
                {mejorDia && (
                  <span className="rounded-md bg-sky-50 px-2.5 py-1 text-xs font-semibold text-[#0a2e63]">
                    Pico: {mejorDia.label} · {formatMoney(mejorDia.ventas)}
                  </span>
                )}
              </div>

              {actividadPorDia.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500">Sin operaciones en este período.</p>
              ) : (
                <div className="mt-4 space-y-2">
                  {actividadPorDia.map((dia) => {
                    const width =
                      dia.ventas > 0 ? Math.max(4, Math.round((dia.ventas / maxDiaVentas) * 100)) : 0;
                    return (
                      <button
                        key={dia.key}
                        type="button"
                        onClick={() => handleIrADia(dia.fecha)}
                        className="group grid w-full grid-cols-12 items-center gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-50"
                      >
                        <span className="col-span-3 text-xs font-semibold text-slate-700 group-hover:text-[#0a2e63] sm:col-span-2">
                          {dia.label}
                        </span>
                        <div className="col-span-4 h-2 overflow-hidden rounded-full bg-slate-100 sm:col-span-6">
                          <div
                            className="h-full rounded-full bg-[#0a2e63] transition-all group-hover:bg-sky-600"
                            style={{ width: `${width}%` }}
                          />
                        </div>
                        <div className="col-span-5 flex items-center justify-end gap-2 text-right text-xs tabular-nums sm:col-span-4">
                          {dia.unidades > 0 ? (
                            <>
                              <span className="font-bold text-slate-900">
                                {formatMoney(dia.ventas)}
                              </span>
                              <span className="hidden w-12 text-right text-slate-400 sm:inline">
                                {dia.unidades} u.
                              </span>
                            </>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-[#0a2e63]">Desglose por producto</h3>
                <p className="text-xs text-slate-400">Participación en la facturación del día</p>
              </div>
              {porProducto.length === 0 ? (
                <div className="mt-6 text-center text-sm text-slate-500">
                  No hay ventas registradas en este día.
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={onNuevaVenta}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0a2e63] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0f3d82]"
                    >
                      <Plus className="h-4 w-4" /> Registrar venta
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {porProducto.map((item) => {
                    const width = Math.max(6, Math.round((item.ventas / maxVentasProd) * 100));
                    return (
                      <div key={item.nombre}>
                        <div className="flex items-center justify-between text-xs sm:text-sm">
                          <span className="font-semibold text-slate-800">
                            {item.nombre}{' '}
                            <span className="font-normal text-slate-400">({item.cantidad} u.)</span>
                          </span>
                          <span className="font-bold tabular-nums text-[#0a2e63]">
                            {formatMoney(item.ventas)}{' '}
                            <span className="text-xs font-semibold text-emerald-700">
                              (+{formatMoney(item.ganancia)})
                            </span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#0a2e63]"
                            style={{ width: `${width}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Patrón semanal histórico */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#0a2e63]">Estacionalidad semanal</h3>
              <p className="text-xs text-slate-400">Volumen histórico por día</p>
            </div>
            {diaMasFuerteHistorico && (
              <span className="shrink-0 whitespace-nowrap rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#0a2e63]">
                Pico: {diaMasFuerteHistorico.nombre}
              </span>
            )}
          </div>

          <div className="mt-5 grid flex-1 grid-cols-7 items-end gap-2 pt-2">
            {patronSemanal.map((d) => {
              const heightPct =
                d.ventas > 0 ? Math.max(12, Math.round((d.ventas / maxPatronSemanal) * 100)) : 4;
              const esPico = diaMasFuerteHistorico?.dayIdx === d.dayIdx && d.ventas > 0;
              return (
                <div key={d.dayIdx} className="flex h-full flex-col items-center justify-end gap-1.5">
                  <span className="text-[10px] font-semibold tabular-nums text-slate-400">
                    {d.unidades > 0 ? `${d.unidades}u` : ''}
                  </span>
                  <div className="flex min-h-[8rem] w-full flex-1 items-end justify-center rounded-lg bg-slate-50 p-1">
                    <div
                      className={`w-full rounded-md transition-all ${
                        esPico
                          ? 'bg-[#0a2e63]'
                          : d.ventas > 0
                          ? 'bg-sky-500/80'
                          : 'bg-slate-200'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${d.nombre}: ${formatMoney(d.ventas)} (${d.unidades} u.)`}
                    />
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      esPico ? 'text-[#0a2e63]' : 'text-slate-500'
                    }`}
                  >
                    {d.nombre}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Fila de finanzas y clientes */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Formas de pago */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="border-b border-slate-100 pb-3 text-sm font-bold text-[#0a2e63]">
            Composición de ingresos
          </h3>
          <div className="mt-3 divide-y divide-slate-100 text-sm">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-600">Efectivo</span>
              <span className="font-bold tabular-nums text-slate-900">
                {formatMoney(resumen.porMetodo.efectivo)}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-600">Transferencia</span>
              <span className="font-bold tabular-nums text-slate-900">
                {formatMoney(resumen.porMetodo.transferencia)}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-amber-700">Fiado (pendiente)</span>
              <span className="font-bold tabular-nums text-amber-700">
                {formatMoney(resumen.porMetodo.fiado)}
              </span>
            </div>
          </div>
        </div>

        {/* Principales clientes */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="border-b border-slate-100 pb-3 text-sm font-bold text-[#0a2e63]">
            Principales clientes
          </h3>
          {topClientes.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">Sin compras en este período.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {topClientes.map((c, idx) => (
                <div key={c.nombre} className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-4 text-xs font-bold text-slate-400">#{idx + 1}</span>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{c.nombre}</p>
                      <p className="text-[11px] text-slate-400">
                        {c.compras} op. · {c.unidades} u.
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold tabular-nums text-[#0a2e63]">
                    {formatMoney(c.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Estado de inventario */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-[#0a2e63]">Estado de inventario</h3>
            <button
              type="button"
              onClick={onIrAStock}
              className="text-xs font-semibold text-sky-700 hover:underline"
            >
              Gestionar
            </button>
          </div>
          {data.productos.length === 1 ? (
            (() => {
              const prod = data.productos[0];
              const bajo = prod.stockActual <= 15;
              const margenU = prod.precioVentaSugerido - prod.costoUnitario;
              return (
                <div className="mt-3 divide-y divide-slate-100 text-sm">
                  <div className="flex items-center justify-between py-2.5">
                    <span className="font-semibold text-slate-800">{prod.nombre}</span>
                    <span
                      className={`rounded-md px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                        bajo ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-[#0a2e63]'
                      }`}
                    >
                      {prod.stockActual} u.
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-slate-500">Costo por unidad</span>
                    <span className="font-semibold tabular-nums text-slate-800">
                      {formatMoney(prod.costoUnitario)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-slate-500">Precio sugerido</span>
                    <span className="font-semibold tabular-nums text-slate-800">
                      {formatMoney(prod.precioVentaSugerido)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-emerald-700">Margen por unidad</span>
                    <span className="font-bold tabular-nums text-emerald-700">
                      +{formatMoney(margenU)}
                    </span>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {data.productos.map((prod) => {
                const bajo = prod.stockActual <= 15;
                const margenU = prod.precioVentaSugerido - prod.costoUnitario;
                return (
                  <div key={prod.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{prod.nombre}</p>
                      <p className="text-[11px] text-slate-400">
                        Costo {formatMoney(prod.costoUnitario)} · Margen {formatMoney(margenU)}/u.
                      </p>
                    </div>
                    <span
                      className={`rounded-md px-2.5 py-1 text-xs font-bold tabular-nums ${
                        bajo ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-[#0a2e63]'
                      }`}
                    >
                      {prod.stockActual} u.
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Tabla corporativa de últimas operaciones */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-bold text-[#0a2e63]">Últimas operaciones del período</h3>
          <button
            type="button"
            onClick={onVerHistorial}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#0a2e63] hover:text-sky-600"
          >
            Ir a Historial <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {ventasFiltradas.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Sin movimientos para mostrar.</p>
        ) : (
          <>
            {/* Vista compacta móvil */}
            <div className="divide-y divide-slate-100 sm:hidden">
              {ventasFiltradas.slice(0, 6).map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {v.cantidad}× {v.productoNombre}
                    </p>
                    <p className="text-xs text-slate-500">
                      {v.clienteNombre} · {formatDateShort(v.fecha)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold tabular-nums text-[#0a2e63]">
                      {formatMoney(v.totalVenta)}
                    </p>
                    <p className="text-[11px] font-semibold tabular-nums text-emerald-700">
                      +{formatMoney(v.ganancia)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Tabla corporativa desktop/tablet */}
            <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-2.5">Fecha</th>
                  <th className="px-4 py-2.5">Cliente</th>
                  <th className="px-4 py-2.5">Producto</th>
                  <th className="px-4 py-2.5 text-right">Cant.</th>
                  <th className="px-4 py-2.5">Pago</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                  <th className="px-5 py-2.5 text-right">Utilidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ventasFiltradas.slice(0, 6).map((v) => (
                  <tr key={v.id} className="transition hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                      {formatDateShort(v.fecha)}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{v.clienteNombre}</td>
                    <td className="px-4 py-3 text-slate-600">{v.productoNombre}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-800">
                      {v.cantidad}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          v.metodoPago === 'fiado'
                            ? 'bg-amber-50 text-amber-800'
                            : v.metodoPago === 'transferencia'
                            ? 'bg-sky-50 text-[#0a2e63]'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {v.metodoPago}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-[#0a2e63]">
                      {formatMoney(v.totalVenta)}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums text-emerald-700">
                      +{formatMoney(v.ganancia)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {mostrarGuia && (
        <GuiaTourModal
          onClose={cerrarGuia}
          onIrASeccion={(tab) => {
            if (onIrASeccion) {
              onIrASeccion(tab);
            } else if (tab === 'ventas') {
              onNuevaVenta();
            } else if (tab === 'historial') {
              onVerHistorial();
            } else if (tab === 'stock') {
              onIrAStock();
            }
          }}
        />
      )}
    </div>
  );
}
