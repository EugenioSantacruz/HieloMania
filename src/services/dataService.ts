import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  Cliente,
  DatosApp,
  MetodoPago,
  MovimientoStock,
  Producto,
  Venta,
} from '../types';

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function cleanUndefined<T extends Record<string, unknown>>(obj: T): DocumentData {
  const out: DocumentData = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function daysAgoIso(days: number, hour = 14): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, Math.floor(Math.random() * 50), 0, 0);
  return d.toISOString();
}

function createInitialEmptyData(): DatosApp {
  return {
    productos: [
      {
        id: 'prod-bolsa-10kg',
        nombre: 'Bolsa de Hielo 10 kg',
        stockActual: 0,
        costoUnitario: 0,
        precioVentaSugerido: 0,
        ultimaActualizacion: new Date().toISOString(),
      },
    ],
    movimientos: [],
    ventas: [],
    clientes: [
      {
        id: 'cli-consumidor-final',
        nombre: 'Consumidor Final',
        fechaAlta: new Date().toISOString(),
      },
    ],
  };
}

function createSeedData(): DatosApp {
  const now = new Date().toISOString();

  const productos: Producto[] = [
    {
      id: 'prod-bolsa-10kg',
      nombre: 'Bolsa de Hielo 10 kg',
      stockActual: 95,
      costoUnitario: 2100,
      precioVentaSugerido: 4800,
      ultimaActualizacion: now,
    },
  ];

  const clientes: Cliente[] = [
    {
      id: 'cli-consumidor-final',
      nombre: 'Consumidor Final',
      nota: 'Venta rápida de mostrador',
      fechaAlta: daysAgoIso(30, 9),
    },
    {
      id: 'cli-kiosco-sol',
      nombre: 'Kiosco El Sol',
      telefono: '0981 543-889',
      direccion: 'Av. San Martín 450',
      nota: 'Compra todos los viernes',
      fechaAlta: daysAgoIso(25, 10),
    },
    {
      id: 'cli-bar-esquina',
      nombre: 'Bar La Esquina',
      telefono: '0982 987-112',
      direccion: 'Belgrano 120',
      nota: 'Pide bolsas de 10 kg',
      fechaAlta: daysAgoIso(20, 11),
    },
    {
      id: 'cli-carniceria-jose',
      nombre: 'Carnicería Don José',
      telefono: '0971 123-445',
      direccion: 'Rivadavia 890',
      fechaAlta: daysAgoIso(12, 8),
    },
  ];

  const ventas: Venta[] = [
    {
      id: 'v-1',
      fecha: daysAgoIso(0, 11),
      clienteId: 'cli-kiosco-sol',
      clienteNombre: 'Kiosco El Sol',
      productoId: 'prod-bolsa-10kg',
      productoNombre: 'Bolsa de Hielo 10 kg',
      cantidad: 8,
      precioUnitario: 4800,
      costoUnitario: 2100,
      totalVenta: 38400,
      ganancia: 21600,
      metodoPago: 'efectivo',
    },
    {
      id: 'v-2',
      fecha: daysAgoIso(0, 15),
      clienteId: 'cli-consumidor-final',
      clienteNombre: 'Consumidor Final',
      productoId: 'prod-bolsa-10kg',
      productoNombre: 'Bolsa de Hielo 10 kg',
      cantidad: 3,
      precioUnitario: 5000,
      costoUnitario: 2100,
      totalVenta: 15000,
      ganancia: 8700,
      metodoPago: 'transferencia',
    },
    {
      id: 'v-3',
      fecha: daysAgoIso(2, 17),
      clienteId: 'cli-bar-esquina',
      clienteNombre: 'Bar La Esquina',
      productoId: 'prod-bolsa-10kg',
      productoNombre: 'Bolsa de Hielo 10 kg',
      cantidad: 6,
      precioUnitario: 4800,
      costoUnitario: 2100,
      totalVenta: 28800,
      ganancia: 16200,
      metodoPago: 'efectivo',
    },
    {
      id: 'v-4',
      fecha: daysAgoIso(5, 19),
      clienteId: 'cli-carniceria-jose',
      clienteNombre: 'Carnicería Don José',
      productoId: 'prod-bolsa-10kg',
      productoNombre: 'Bolsa de Hielo 10 kg',
      cantidad: 10,
      precioUnitario: 4500,
      costoUnitario: 2100,
      totalVenta: 45000,
      ganancia: 24000,
      metodoPago: 'fiado',
      nota: 'Paga a fin de semana',
    },
    {
      id: 'v-5',
      fecha: daysAgoIso(9, 13),
      clienteId: 'cli-kiosco-sol',
      clienteNombre: 'Kiosco El Sol',
      productoId: 'prod-bolsa-10kg',
      productoNombre: 'Bolsa de Hielo 10 kg',
      cantidad: 12,
      precioUnitario: 4800,
      costoUnitario: 2050,
      totalVenta: 57600,
      ganancia: 33000,
      metodoPago: 'transferencia',
    },
  ];

  const movimientos: MovimientoStock[] = [
    {
      id: 'mov-1',
      fecha: daysAgoIso(10, 8),
      productoId: 'prod-bolsa-10kg',
      productoNombre: 'Bolsa de Hielo 10 kg',
      tipo: 'ingreso',
      cantidad: 134,
      costoUnitario: 2100,
      nota: 'Stock inicial de cámara',
    },
    ...ventas.map((v) => ({
      id: `mov-v-${v.id}`,
      fecha: v.fecha,
      productoId: v.productoId,
      productoNombre: v.productoNombre,
      tipo: 'venta' as const,
      cantidad: -v.cantidad,
      costoUnitario: v.costoUnitario,
      nota: `Venta a ${v.clienteNombre}`,
    })),
  ];

  return { productos, movimientos, ventas, clientes };
}

async function fetchAllFromFirestore(): Promise<DatosApp> {
  const [prodSnap, cliSnap, ventaSnap, movSnap] = await Promise.all([
    getDocs(collection(db, 'productos')),
    getDocs(collection(db, 'clientes')),
    getDocs(query(collection(db, 'ventas'), orderBy('fecha', 'desc'))),
    getDocs(query(collection(db, 'movimientos'), orderBy('fecha', 'desc'))),
  ]);

  const productos = prodSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Producto);
  const clientes = cliSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Cliente);
  const ventas = ventaSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Venta);
  const movimientos = movSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as MovimientoStock);

  return { productos, clientes, ventas, movimientos };
}

async function replaceAllInFirestore(data: DatosApp): Promise<void> {
  const existing = await Promise.all([
    getDocs(collection(db, 'productos')),
    getDocs(collection(db, 'clientes')),
    getDocs(collection(db, 'ventas')),
    getDocs(collection(db, 'movimientos')),
  ]);

  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  for (const snap of existing) {
    for (const d of snap.docs) {
      ops.push((b) => b.delete(d.ref));
    }
  }

  for (const p of data.productos) {
    ops.push((b) => b.set(doc(db, 'productos', p.id), cleanUndefined({ ...p })));
  }
  for (const c of data.clientes) {
    ops.push((b) => b.set(doc(db, 'clientes', c.id), cleanUndefined({ ...c })));
  }
  for (const v of data.ventas) {
    ops.push((b) => b.set(doc(db, 'ventas', v.id), cleanUndefined({ ...v })));
  }
  for (const m of data.movimientos) {
    ops.push((b) => b.set(doc(db, 'movimientos', m.id), cleanUndefined({ ...m })));
  }

  const CHUNK_SIZE = 450;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    for (const fn of ops.slice(i, i + CHUNK_SIZE)) {
      fn(batch);
    }
    await batch.commit();
  }
}

export const dataService = {
  async obtenerTodo(): Promise<DatosApp> {
    const data = await fetchAllFromFirestore();
    if (
      data.productos.length === 0 &&
      data.clientes.length === 0 &&
      data.ventas.length === 0
    ) {
      const initial = createInitialEmptyData();
      await replaceAllInFirestore(initial);
      return initial;
    }
    return data;
  },

  async registrarVenta(input: {
    clienteId: string;
    productoId: string;
    cantidad: number;
    precioUnitario: number;
    metodoPago: MetodoPago;
    fecha?: string;
    nota?: string;
  }): Promise<DatosApp> {
    if (input.cantidad <= 0) throw new Error('La cantidad debe ser mayor a 0');

    const prodRef = doc(db, 'productos', input.productoId);
    const cliRef = doc(db, 'clientes', input.clienteId);
    const ventaId = `v-${uid()}`;
    const ventaRef = doc(db, 'ventas', ventaId);
    const movRef = doc(db, 'movimientos', `mov-${uid()}`);

    await runTransaction(db, async (tx) => {
      const prodSnap = await tx.get(prodRef);
      if (!prodSnap.exists()) throw new Error('Producto no encontrado');
      const producto = { id: prodSnap.id, ...prodSnap.data() } as Producto;

      if (producto.stockActual < input.cantidad) {
        throw new Error(`Stock insuficiente. Disponible: ${producto.stockActual}`);
      }

      const cliSnap = await tx.get(cliRef);
      const cliente = cliSnap.exists()
        ? ({ id: cliSnap.id, ...cliSnap.data() } as Pick<Cliente, 'id' | 'nombre'>)
        : { id: 'cli-consumidor-final', nombre: 'Consumidor Final' };

      const fecha = input.fecha || new Date().toISOString();
      const totalVenta = input.cantidad * input.precioUnitario;
      const costoUnitario = producto.costoUnitario;
      const ganancia = totalVenta - input.cantidad * costoUnitario;

      const nuevaVenta: Venta = {
        id: ventaId,
        fecha,
        clienteId: cliente.id,
        clienteNombre: cliente.nombre,
        productoId: producto.id,
        productoNombre: producto.nombre,
        cantidad: input.cantidad,
        precioUnitario: input.precioUnitario,
        costoUnitario,
        totalVenta,
        ganancia,
        metodoPago: input.metodoPago,
        nota: input.nota?.trim() || undefined,
      };

      const nuevoMov: MovimientoStock = {
        id: movRef.id,
        fecha,
        productoId: producto.id,
        productoNombre: producto.nombre,
        tipo: 'venta',
        cantidad: -input.cantidad,
        costoUnitario,
        nota: `Venta a ${cliente.nombre}`,
      };

      tx.update(prodRef, {
        stockActual: producto.stockActual - input.cantidad,
        ultimaActualizacion: new Date().toISOString(),
      });
      tx.set(ventaRef, cleanUndefined({ ...nuevaVenta }));
      tx.set(movRef, cleanUndefined({ ...nuevoMov }));
    });

    return fetchAllFromFirestore();
  },

  async editarVenta(input: {
    ventaId: string;
    fecha: string;
    clienteId: string;
    productoId: string;
    cantidad: number;
    precioUnitario: number;
    metodoPago: MetodoPago;
    nota?: string;
  }): Promise<DatosApp> {
    if (input.cantidad <= 0) throw new Error('La cantidad debe ser mayor a 0');

    const ventaRef = doc(db, 'ventas', input.ventaId);
    const cliRef = doc(db, 'clientes', input.clienteId);
    const prodNuevoRef = doc(db, 'productos', input.productoId);

    await runTransaction(db, async (tx) => {
      const ventaSnap = await tx.get(ventaRef);
      if (!ventaSnap.exists()) throw new Error('Venta no encontrada');
      const venta = { id: ventaSnap.id, ...ventaSnap.data() } as Venta;

      const prodAnteriorRef = doc(db, 'productos', venta.productoId);
      const mismoProducto = venta.productoId === input.productoId;

      const prodNuevoSnap = await tx.get(prodNuevoRef);
      if (!prodNuevoSnap.exists()) throw new Error('Producto no encontrado');
      const prodNuevo = { id: prodNuevoSnap.id, ...prodNuevoSnap.data() } as Producto;

      const prodAnteriorSnap = mismoProducto ? prodNuevoSnap : await tx.get(prodAnteriorRef);
      const prodAnterior = prodAnteriorSnap.exists()
        ? ({ id: prodAnteriorSnap.id, ...prodAnteriorSnap.data() } as Producto)
        : null;

      const cliSnap = await tx.get(cliRef);
      const cliente = cliSnap.exists()
        ? ({ id: cliSnap.id, ...cliSnap.data() } as Pick<Cliente, 'id' | 'nombre'>)
        : { id: 'cli-consumidor-final', nombre: 'Consumidor Final' };

      const now = new Date().toISOString();

      if (mismoProducto) {
        const stockDisponible = prodNuevo.stockActual + venta.cantidad;
        if (stockDisponible < input.cantidad) {
          throw new Error(
            `Stock insuficiente en ${prodNuevo.nombre}. Disponible: ${stockDisponible}`
          );
        }
        tx.update(prodNuevoRef, {
          stockActual: stockDisponible - input.cantidad,
          ultimaActualizacion: now,
        });
      } else {
        if (prodNuevo.stockActual < input.cantidad) {
          throw new Error(
            `Stock insuficiente en ${prodNuevo.nombre}. Disponible: ${prodNuevo.stockActual}`
          );
        }
        if (prodAnterior) {
          tx.update(prodAnteriorRef, {
            stockActual: prodAnterior.stockActual + venta.cantidad,
            ultimaActualizacion: now,
          });
        }
        tx.update(prodNuevoRef, {
          stockActual: prodNuevo.stockActual - input.cantidad,
          ultimaActualizacion: now,
        });
      }

      const totalVenta = input.cantidad * input.precioUnitario;
      const costoUnitario = mismoProducto ? venta.costoUnitario : prodNuevo.costoUnitario;
      const ganancia = totalVenta - input.cantidad * costoUnitario;

      const updatedFields: DocumentData = {
        fecha: input.fecha,
        clienteId: cliente.id,
        clienteNombre: cliente.nombre,
        productoId: prodNuevo.id,
        productoNombre: prodNuevo.nombre,
        cantidad: input.cantidad,
        precioUnitario: input.precioUnitario,
        costoUnitario,
        totalVenta,
        ganancia,
        metodoPago: input.metodoPago,
      };
      if (input.nota?.trim()) {
        updatedFields.nota = input.nota.trim();
      } else {
        updatedFields.nota = '';
      }

      tx.update(ventaRef, updatedFields);
    });

    return fetchAllFromFirestore();
  },

  async eliminarVenta(ventaId: string): Promise<DatosApp> {
    const ventaRef = doc(db, 'ventas', ventaId);
    const movRef = doc(db, 'movimientos', `mov-${uid()}`);

    await runTransaction(db, async (tx) => {
      const ventaSnap = await tx.get(ventaRef);
      if (!ventaSnap.exists()) return;
      const venta = { id: ventaSnap.id, ...ventaSnap.data() } as Venta;

      const prodRef = doc(db, 'productos', venta.productoId);
      const prodSnap = await tx.get(prodRef);

      if (prodSnap.exists()) {
        const prod = prodSnap.data() as Producto;
        tx.update(prodRef, {
          stockActual: prod.stockActual + venta.cantidad,
          ultimaActualizacion: new Date().toISOString(),
        });
      }

      tx.delete(ventaRef);
      tx.set(
        movRef,
        cleanUndefined({
          id: movRef.id,
          fecha: new Date().toISOString(),
          productoId: venta.productoId,
          productoNombre: venta.productoNombre,
          tipo: 'ajuste',
          cantidad: venta.cantidad,
          costoUnitario: venta.costoUnitario,
          nota: `Anulación de venta (${venta.clienteNombre})`,
        })
      );
    });

    return fetchAllFromFirestore();
  },

  async agregarStock(input: {
    productoId: string;
    cantidad: number;
    tipo: 'ingreso' | 'ajuste';
    nuevoCostoUnitario?: number;
    nota?: string;
  }): Promise<DatosApp> {
    if (input.tipo === 'ingreso' && input.cantidad <= 0) {
      throw new Error('La cantidad de ingreso debe ser mayor a 0');
    }

    const prodRef = doc(db, 'productos', input.productoId);
    const movRef = doc(db, 'movimientos', `mov-${uid()}`);

    await runTransaction(db, async (tx) => {
      const prodSnap = await tx.get(prodRef);
      if (!prodSnap.exists()) throw new Error('Producto no encontrado');
      const producto = { id: prodSnap.id, ...prodSnap.data() } as Producto;

      const delta = input.tipo === 'ingreso' ? Math.abs(input.cantidad) : input.cantidad;
      const nuevoStock = producto.stockActual + delta;
      if (nuevoStock < 0) {
        throw new Error('El stock no puede quedar negativo');
      }

      const costoActualizado =
        typeof input.nuevoCostoUnitario === 'number' && input.nuevoCostoUnitario >= 0
          ? input.nuevoCostoUnitario
          : producto.costoUnitario;

      tx.update(prodRef, {
        stockActual: nuevoStock,
        costoUnitario: costoActualizado,
        ultimaActualizacion: new Date().toISOString(),
      });

      tx.set(
        movRef,
        cleanUndefined({
          id: movRef.id,
          fecha: new Date().toISOString(),
          productoId: producto.id,
          productoNombre: producto.nombre,
          tipo: input.tipo,
          cantidad: delta,
          costoUnitario: costoActualizado,
          nota:
            input.nota?.trim() ||
            (input.tipo === 'ingreso' ? 'Reposición de stock' : 'Ajuste manual'),
        })
      );
    });

    return fetchAllFromFirestore();
  },

  async actualizarProducto(input: {
    productoId: string;
    nombre?: string;
    costoUnitario: number;
    precioVentaSugerido: number;
  }): Promise<DatosApp> {
    const prodRef = doc(db, 'productos', input.productoId);
    const updates: DocumentData = {
      costoUnitario: Math.max(0, input.costoUnitario),
      precioVentaSugerido: Math.max(0, input.precioVentaSugerido),
      ultimaActualizacion: new Date().toISOString(),
    };
    if (input.nombre?.trim()) {
      updates.nombre = input.nombre.trim();
    }
    await updateDoc(prodRef, updates);
    return fetchAllFromFirestore();
  },

  async crearProducto(input: {
    nombre: string;
    stockInicial: number;
    costoUnitario: number;
    precioVentaSugerido: number;
  }): Promise<DatosApp> {
    const nombre = input.nombre.trim();
    if (!nombre) throw new Error('Ingresá un nombre para el producto');

    const nuevo: Producto = {
      id: `prod-${uid()}`,
      nombre,
      stockActual: Math.max(0, input.stockInicial),
      costoUnitario: Math.max(0, input.costoUnitario),
      precioVentaSugerido: Math.max(0, input.precioVentaSugerido),
      ultimaActualizacion: new Date().toISOString(),
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'productos', nuevo.id), cleanUndefined({ ...nuevo }));

    if (nuevo.stockActual > 0) {
      const movId = `mov-${uid()}`;
      batch.set(
        doc(db, 'movimientos', movId),
        cleanUndefined({
          id: movId,
          fecha: new Date().toISOString(),
          productoId: nuevo.id,
          productoNombre: nuevo.nombre,
          tipo: 'ingreso',
          cantidad: nuevo.stockActual,
          costoUnitario: nuevo.costoUnitario,
          nota: 'Stock inicial',
        })
      );
    }

    await batch.commit();
    return fetchAllFromFirestore();
  },

  async eliminarProducto(productoId: string): Promise<DatosApp> {
    const [prodsSnap, ventasSnap] = await Promise.all([
      getDocs(collection(db, 'productos')),
      getDocs(query(collection(db, 'ventas'), where('productoId', '==', productoId), limit(1))),
    ]);

    if (prodsSnap.size <= 1) {
      throw new Error('Debe haber al menos un producto activo.');
    }
    if (!ventasSnap.empty) {
      throw new Error('No podés eliminar un producto con ventas registradas.');
    }

    await deleteDoc(doc(db, 'productos', productoId));
    return fetchAllFromFirestore();
  },

  async crearCliente(input: {
    nombre: string;
    telefono?: string;
    direccion?: string;
    nota?: string;
  }): Promise<{ data: DatosApp; cliente: Cliente }> {
    const nombre = input.nombre.trim();
    if (!nombre) throw new Error('El nombre del cliente es obligatorio');

    const cliente: Cliente = {
      id: `cli-${uid()}`,
      nombre,
      telefono: input.telefono?.trim() || undefined,
      direccion: input.direccion?.trim() || undefined,
      nota: input.nota?.trim() || undefined,
      fechaAlta: new Date().toISOString(),
    };

    await setDoc(doc(db, 'clientes', cliente.id), cleanUndefined({ ...cliente }));
    const data = await fetchAllFromFirestore();
    return { data, cliente };
  },

  async editarCliente(input: {
    clienteId: string;
    nombre: string;
    telefono?: string;
    direccion?: string;
    nota?: string;
  }): Promise<DatosApp> {
    const nombre = input.nombre.trim();
    if (!nombre) throw new Error('El nombre del cliente es obligatorio');

    const cliRef = doc(db, 'clientes', input.clienteId);
    const ventasSnap = await getDocs(
      query(collection(db, 'ventas'), where('clienteId', '==', input.clienteId))
    );

    const batch = writeBatch(db);
    batch.update(cliRef, {
      nombre,
      telefono: input.telefono?.trim() || '',
      direccion: input.direccion?.trim() || '',
      nota: input.nota?.trim() || '',
    });

    for (const vDoc of ventasSnap.docs) {
      batch.update(vDoc.ref, { clienteNombre: nombre });
    }

    await batch.commit();
    return fetchAllFromFirestore();
  },

  async eliminarCliente(clienteId: string): Promise<DatosApp> {
    if (clienteId === 'cli-consumidor-final') {
      throw new Error('No se puede eliminar Consumidor Final.');
    }
    const ventasSnap = await getDocs(
      query(collection(db, 'ventas'), where('clienteId', '==', clienteId), limit(1))
    );
    if (!ventasSnap.empty) {
      throw new Error('No podés eliminar un cliente con ventas registradas.');
    }

    await deleteDoc(doc(db, 'clientes', clienteId));
    return fetchAllFromFirestore();
  },

  async resetearDemo(): Promise<DatosApp> {
    const seed = createSeedData();
    await replaceAllInFirestore(seed);
    return seed;
  },

  async vaciarDatos(): Promise<DatosApp> {
    const empty = createInitialEmptyData();
    await replaceAllInFirestore(empty);
    return empty;
  },

  async exportarRespaldo(): Promise<string> {
    const data = await fetchAllFromFirestore();
    return JSON.stringify(data, null, 2);
  },

  async importarRespaldo(jsonText: string): Promise<DatosApp> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new Error('El archivo no tiene un formato JSON válido.');
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Estructura de respaldo inválida.');
    }

    const candidate = parsed as Partial<DatosApp>;
    if (
      !Array.isArray(candidate.productos) ||
      !Array.isArray(candidate.movimientos) ||
      !Array.isArray(candidate.ventas) ||
      !Array.isArray(candidate.clientes)
    ) {
      throw new Error('Faltan colecciones requeridas en el respaldo.');
    }

    if (candidate.productos.length === 0) {
      throw new Error('El respaldo debe incluir al menos un producto.');
    }

    const restored: DatosApp = {
      productos: candidate.productos,
      movimientos: candidate.movimientos,
      ventas: candidate.ventas,
      clientes: candidate.clientes,
    };

    await replaceAllInFirestore(restored);
    return restored;
  },
};
