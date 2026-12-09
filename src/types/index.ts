export type MetodoPago = 'efectivo' | 'transferencia' | 'fiado';

export type TipoMovimiento = 'ingreso' | 'venta' | 'ajuste';

export interface Producto {
  id: string;
  nombre: string;
  stockActual: number;
  costoUnitario: number;
  precioVentaSugerido: number;
  ultimaActualizacion: string;
}

export interface MovimientoStock {
  id: string;
  fecha: string;
  productoId: string;
  productoNombre: string;
  tipo: TipoMovimiento;
  cantidad: number;
  costoUnitario: number;
  nota?: string;
}

export interface Cliente {
  id: string;
  nombre: string;
  telefono?: string;
  direccion?: string;
  nota?: string;
  fechaAlta: string;
}

export interface Venta {
  id: string;
  fecha: string;
  clienteId: string;
  clienteNombre: string;
  productoId: string;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  costoUnitario: number;
  totalVenta: number;
  ganancia: number;
  metodoPago: MetodoPago;
  nota?: string;
}

export interface DatosApp {
  productos: Producto[];
  movimientos: MovimientoStock[];
  ventas: Venta[];
  clientes: Cliente[];
}
