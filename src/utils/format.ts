export type Periodo = 'dia' | 'semana' | 'mes';

export function formatMoney(value: number): string {
  const absFormatted = new Intl.NumberFormat('es-PY', {
    maximumFractionDigits: 0,
  }).format(Math.abs(Math.round(value)));
  return value < 0 ? `-Gs. ${absFormatted}` : `Gs. ${absFormatted}`;
}

export function formatDateShort(iso: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function toLocalDateTimeInput(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getPeriodRange(periodo: Periodo, refDate = new Date()): { start: Date; end: Date; label: string } {
  const start = new Date(refDate);
  const end = new Date(refDate);

  if (periodo === 'dia') {
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    const label = new Intl.DateTimeFormat('es-AR', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    }).format(refDate);
    return { start, end, label };
  }

  if (periodo === 'semana') {
    const day = start.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    start.setDate(start.getDate() + diffToMonday);
    start.setHours(0, 0, 0, 0);

    end.setTime(start.getTime());
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);

    const fmt = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' });
    return { start, end, label: `${fmt.format(start)} al ${fmt.format(end)}` };
  }

  // mes
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  end.setMonth(start.getMonth() + 1, 0);
  end.setHours(23, 59, 59, 999);

  const label = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(refDate);
  return { start, end, label };
}
