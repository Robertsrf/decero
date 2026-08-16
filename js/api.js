import { supabase } from "./supabaseClient.js";
import {
  state,
  migrarPrecios,
  normalizarMetas,
  FASES_ARREGLOS_DEFECTO,
  FASES_CAMISAS_DEFECTO,
  FASES_SUBLIMACION_DEFECTO,
} from "./state.js";
import { getUsuarioActual } from "./auth.js";
import { registrarAutorEtapaFinal } from "./ui/avisoEtapaFinal.js";

// ============================================================
// LOS TRES TABLEROS COMPARTEN LA MISMA FORMA
//
// Cada área tiene su tabla principal (el pedido) y su tabla de líneas. Lo único
// que cambia son las columnas propias de cada negocio, así que se declaran aquí
// una vez y el resto del archivo trabaja igual para las tres.
// ============================================================
export const TABLAS = {
  arreglos: {
    tabla: "arreglos",
    tablaItems: "arreglo_items",
    fk: "arreglo_id",
    entidad: "arreglo",
    stateKey: "arreglos",
    fasesKey: "fasesArreglos",
    seccionLog: "Arreglos",
    icono: "🎁",
    nombre: "Arreglos y regalos",
  },
  camisas: {
    tabla: "camisas",
    tablaItems: "camisa_items",
    fk: "camisa_id",
    entidad: "camisa",
    stateKey: "camisas",
    fasesKey: "fasesCamisas",
    seccionLog: "Camisas",
    icono: "👕",
    nombre: "Camisas",
  },
  sublimacion: {
    tabla: "sublimacion",
    tablaItems: "sublimacion_items",
    fk: "sublimacion_id",
    entidad: "sublimacion",
    stateKey: "sublimacion",
    fasesKey: "fasesSublimacion",
    seccionLog: "Sublimación",
    icono: "☕",
    nombre: "Sublimación",
  },
};

// Cuál es el tablero de una entidad ('arreglo' -> 'arreglos').
const TABLERO_POR_ENTIDAD = { arreglo: "arreglos", camisa: "camisas", sublimacion: "sublimacion" };

// ============================================================
// LOG DE CAMBIOS
// ============================================================
export async function registrarLog(seccion, descripcion) {
  try {
    const u = getUsuarioActual();
    await supabase.from("logs").insert({ usuario: u ? u.nombre : "?", seccion, descripcion });
  } catch (e) {
    // El log nunca debe romper la acción principal.
  }
}

export async function cargarLogs() {
  const { data, error } = await supabase.from("logs").select("*").order("creado_at", { ascending: false }).limit(500);
  if (error) {
    state.logs = [];
    return state.logs;
  }
  state.logs = data || [];
  return state.logs;
}

export function suscribirLogs(cb) {
  const canal = supabase.channel("decero-logs");
  canal.on("postgres_changes", { event: "INSERT", schema: "public", table: "logs" }, (payload) => {
    if (payload.new) {
      state.logs.unshift(payload.new);
      cb(payload.new);
    }
  });
  canal.subscribe();
  return canal;
}

// ============================================================
// Editar con acuse de recibo.
//
// Si los permisos de la base (RLS) le niegan el UPDATE a esta cuenta, Postgres
// NO devuelve error: simplemente no cambia ninguna fila, y la app parecería "no
// hacer caso". Pidiendo el id de vuelta sabemos si de verdad se guardó.
// ============================================================
async function actualizarFila(tabla, id, campos) {
  const { data, error } = await supabase.from(tabla).update(campos).eq("id", id).select("id");
  if (error) throw error;
  if (!data || !data.length) {
    throw new Error(
      "El cambio no se guardó: la base de datos no le permite editar a esta cuenta (row-level security), " +
        "o el registro ya no existe. Revisa los permisos del usuario."
    );
  }
  return data;
}

function agruparPor(rows, key) {
  const mapa = new Map();
  (rows || []).forEach((row) => {
    const k = row[key];
    if (!mapa.has(k)) mapa.set(k, []);
    mapa.get(k).push(row);
  });
  return mapa;
}

function mapPagoRow(pg) {
  return { id: pg.id, fecha: pg.fecha, monto: Number(pg.monto) };
}

// ============================================================
// MAPEO FILA (Supabase) <-> OBJETO EN MEMORIA
// ============================================================
function itemFromRow(cual, it) {
  const base = {
    id: it.id,
    descripcion: it.descripcion || "",
    cantidad: Number(it.cantidad) || 0,
    precioUnitario: Number(it.precio_unitario) || 0,
  };
  if (cual === "arreglos") base.tipo = it.tipo || "otro";
  if (cual === "camisas") {
    base.genero = it.genero || "Unisex";
    base.talla = it.talla || "";
  }
  if (cual === "sublimacion") base.articulo = it.articulo || "otro";
  return base;
}

function itemToRow(cual, it, pedidoId) {
  const cfg = TABLAS[cual];
  const base = {
    [cfg.fk]: pedidoId,
    descripcion: it.descripcion || null,
    cantidad: it.cantidad,
    precio_unitario: it.precioUnitario,
  };
  if (cual === "arreglos") base.tipo = it.tipo || "otro";
  if (cual === "camisas") {
    base.genero = it.genero || "Unisex";
    base.talla = it.talla || "";
  }
  if (cual === "sublimacion") base.articulo = it.articulo || "otro";
  return base;
}

function pedidoFromRow(cual, row, items, pagos) {
  const p = {
    id: row.id,
    cliente: {
      nombre: row.cliente_nombre || row.cliente || "",
      telefono: row.cliente_telefono || "",
      notas: row.cliente_notas || "",
    },
    descripcion: row.descripcion || "",
    items: (items || []).map((it) => itemFromRow(cual, it)),
    estado: row.estado || "Pedido",
    fechaInicio: row.fecha_inicio || null,
    fechaEntrega: row.fecha_entrega || null,
    fechaEstado: row.fecha_estado || null,
    avisoDias: row.aviso_dias == null ? null : Number(row.aviso_dias),
    abono: Number(row.abono || 0),
    pagos: (pagos || []).map(mapPagoRow),
    creado: row.creado_at,
  };
  if (cual === "arreglos") {
    p.ocasion = row.ocasion || "otro";
    p.dedicatoria = row.dedicatoria || "";
    p.entregaTipo = row.entrega_tipo || "retira";
    p.direccionEntrega = row.direccion_entrega || "";
    p.costoDelivery = Number(row.costo_delivery || 0);
  }
  if (cual === "camisas") p.tecnica = row.tecnica || "full_print";
  // Sublimación guarda el nombre del cliente en una sola columna `cliente`.
  if (cual === "sublimacion") p.cliente = { nombre: row.cliente || "", telefono: "", notas: "" };
  return p;
}

function pedidoToRow(cual, datos) {
  const base = {
    descripcion: datos.descripcion || null,
    fecha_inicio: datos.fechaInicio || null,
    fecha_entrega: datos.fechaEntrega || null,
    aviso_dias: datos.avisoDias == null ? null : datos.avisoDias,
    abono: datos.abono || 0,
  };
  if (cual === "sublimacion") {
    base.cliente = datos.cliente.nombre;
  } else {
    base.cliente_nombre = datos.cliente.nombre;
    base.cliente_telefono = datos.cliente.telefono || null;
    base.cliente_notas = datos.cliente.notas || null;
  }
  if (cual === "arreglos") {
    base.ocasion = datos.ocasion || "otro";
    base.dedicatoria = datos.dedicatoria || null;
    base.entrega_tipo = datos.entregaTipo || "retira";
    base.direccion_entrega = datos.direccionEntrega || null;
    base.costo_delivery = datos.costoDelivery || 0;
  }
  if (cual === "camisas") base.tecnica = datos.tecnica || "full_print";
  return base;
}

function redesFromRow(row) {
  return {
    id: row.id,
    cliente: row.cliente,
    telefono: row.telefono || "",
    notas: row.notas || "",
    descripcion: row.descripcion || "",
    plan: row.plan || "basico",
    planNombre: row.plan_nombre || "",
    montoMensual: Number(row.monto_mensual || 0),
    diaCorte: Number(row.dia_corte || 1),
    fechaInicio: row.fecha_inicio || null,
    fechaFin: row.fecha_fin || null,
    estado: row.estado || "activo",
    redes: Array.isArray(row.redes) ? row.redes : [],
    entregables: row.entregables && typeof row.entregables === "object" ? row.entregables : {},
    creado: row.creado_at,
  };
}

function redesToRow(d) {
  return {
    cliente: d.cliente,
    telefono: d.telefono || null,
    notas: d.notas || null,
    descripcion: d.descripcion || null,
    plan: d.plan || "basico",
    plan_nombre: d.planNombre || null,
    monto_mensual: d.montoMensual || 0,
    dia_corte: d.diaCorte || 1,
    fecha_inicio: d.fechaInicio || null,
    fecha_fin: d.fechaFin || null,
    estado: d.estado || "activo",
    redes: d.redes || [],
    entregables: d.entregables || {},
  };
}

function mensualidadFromRow(row) {
  return {
    id: row.id,
    redesId: row.redes_id,
    periodo: row.periodo,
    monto: Number(row.monto || 0),
    pagado: !!row.pagado,
    fechaPago: row.fecha_pago || null,
    entregado: row.entregado && typeof row.entregado === "object" ? row.entregado : {},
    notas: row.notas || "",
    creado: row.creado_at,
  };
}

function perdidaFromRow(row) {
  return {
    id: row.id,
    fecha: row.fecha,
    tipo: row.tipo || "perdida",
    area: row.area || "sublimacion",
    descripcion: row.descripcion || "",
    cantidad: Number(row.cantidad || 0),
    costoUnitario: Number(row.costo_unitario || 0),
    creado: row.creado_at,
  };
}

// ============================================================
// CARGA
// ============================================================
async function cargarTablero(cual) {
  const cfg = TABLAS[cual];
  const [{ data: rows, error }, { data: items, error: e2 }, { data: pagos, error: e3 }] = await Promise.all([
    supabase.from(cfg.tabla).select("*").order("creado_at", { ascending: true }),
    supabase.from(cfg.tablaItems).select("*"),
    supabase.from("pagos").select("*").eq("entidad_tipo", cfg.entidad),
  ]);
  if (error) throw error;
  if (e2) throw e2;
  if (e3) throw e3;
  const itemsPorPedido = agruparPor(items, cfg.fk);
  const pagosPorEntidad = agruparPor(pagos, "entidad_id");
  state[cfg.stateKey] = (rows || []).map((row) =>
    pedidoFromRow(cual, row, itemsPorPedido.get(row.id), pagosPorEntidad.get(row.id))
  );
}

const cargarArreglos = () => cargarTablero("arreglos");
const cargarCamisas = () => cargarTablero("camisas");
const cargarSublimacion = () => cargarTablero("sublimacion");

async function cargarRedes() {
  const { data, error } = await supabase.from("redes_clientes").select("*").order("cliente", { ascending: true });
  if (error) throw error;
  state.redes = (data || []).map(redesFromRow);
}

async function cargarMensualidades() {
  const { data, error } = await supabase.from("redes_mensualidades").select("*").order("periodo", { ascending: false });
  if (error) throw error;
  state.mensualidades = (data || []).map(mensualidadFromRow);
}

async function cargarPerdidas() {
  const { data, error } = await supabase.from("perdidas").select("*").order("fecha", { ascending: false });
  if (error) throw error;
  state.perdidas = (data || []).map(perdidaFromRow);
}

async function cargarPrecios() {
  const { data: row, error } = await supabase.from("precios_config").select("*").eq("id", 1).maybeSingle();
  if (error) throw error;
  state.precios = migrarPrecios(row ? row.data : null);
}

function normalizarFases(arr, defecto) {
  if (!Array.isArray(arr) || !arr.length) return defecto.map((f) => ({ ...f }));
  return arr
    .filter((f) => f && f.id && f.nombre)
    .map((f) => ({ id: String(f.id), nombre: String(f.nombre), color: f.color || "#9CA3AF" }));
}

async function cargarTablerosConfig() {
  const { data: row, error } = await supabase.from("tableros_config").select("*").eq("id", 1).maybeSingle();
  if (error) {
    // Si la tabla aún no existe, se usan las fases por defecto.
    state.fasesArreglos = FASES_ARREGLOS_DEFECTO.map((f) => ({ ...f }));
    state.fasesCamisas = FASES_CAMISAS_DEFECTO.map((f) => ({ ...f }));
    state.fasesSublimacion = FASES_SUBLIMACION_DEFECTO.map((f) => ({ ...f }));
    return;
  }
  state.fasesArreglos = normalizarFases(row ? row.arreglos : null, FASES_ARREGLOS_DEFECTO);
  state.fasesCamisas = normalizarFases(row ? row.camisas : null, FASES_CAMISAS_DEFECTO);
  state.fasesSublimacion = normalizarFases(row ? row.sublimacion : null, FASES_SUBLIMACION_DEFECTO);
}

export async function guardarFasesTablero(cual, fases) {
  const cfg = TABLAS[cual];
  if (!cfg) return;
  const { error } = await supabase.from("tableros_config").upsert({ id: 1, [cual]: fases });
  if (error) throw error;
  state[cfg.fasesKey] = fases;
  registrarLog("Sistema", `Configuró las secciones del tablero de ${cfg.nombre.toLowerCase()}`);
}

async function cargarMetas() {
  const { data: row, error } = await supabase.from("metas_config").select("*").eq("id", 1).maybeSingle();
  if (error) {
    state.metas = normalizarMetas(null);
    return;
  }
  state.metas = normalizarMetas(row ? row.data : null);
}

export async function guardarMetas(metas) {
  const { error } = await supabase.from("metas_config").upsert({ id: 1, data: metas });
  if (error) throw error;
  state.metas = normalizarMetas(metas);
  registrarLog("Sistema", "Actualizó las metas de producción");
}

async function cargarMetasHistorial() {
  const { data, error } = await supabase.from("metas_historial").select("*");
  if (error) {
    state.metasHistorial = [];
    return;
  }
  state.metasHistorial = (data || []).map((row) => ({
    periodo: row.periodo,
    clave: row.clave,
    metas: normalizarMetas(row.data),
  }));
}

// Congela las metas vigentes de un período ya cerrado (una sola vez por período).
export async function guardarSnapshotMetas(periodo, clave, metas) {
  const { error } = await supabase.from("metas_historial").insert({ periodo, clave, data: metas });
  if (error) return false;
  state.metasHistorial.push({ periodo, clave, metas: normalizarMetas(metas) });
  return true;
}

// Qué recargar cuando llega un aviso de cambio de cada tabla.
const CARGADORES = {
  arreglos: cargarArreglos,
  arreglo_items: cargarArreglos,
  camisas: cargarCamisas,
  camisa_items: cargarCamisas,
  sublimacion: cargarSublimacion,
  sublimacion_items: cargarSublimacion,
  redes_clientes: cargarRedes,
  redes_mensualidades: cargarMensualidades,
  perdidas: cargarPerdidas,
  pagos: async () => {
    await Promise.all([cargarArreglos(), cargarCamisas(), cargarSublimacion()]);
  },
  precios_config: cargarPrecios,
  tableros_config: cargarTablerosConfig,
  metas_config: cargarMetas,
  metas_historial: cargarMetasHistorial,
  usuarios: cargarUsuarios,
};

export async function cargarTodo() {
  await Promise.all([
    cargarArreglos(),
    cargarCamisas(),
    cargarSublimacion(),
    cargarRedes(),
    cargarMensualidades(),
    cargarPerdidas(),
    cargarPrecios(),
    cargarTablerosConfig(),
    cargarMetas(),
    cargarMetasHistorial(),
    cargarUsuarios(),
  ]);
}

// ============================================================
// TIEMPO REAL
//
// opciones:
//   onEstado(status)    -> estado del canal ("SUBSCRIBED", "CHANNEL_ERROR"...)
//                          para reconectar y mostrarlo en pantalla.
//   onEtapaFinal(datos) -> aviso instantáneo de que una tarjeta llegó a la
//                          última etapa (lo manda quien la movió).
// ============================================================
export const EVENTO_ETAPA_FINAL = "etapa-final";

let canalPrincipal = null;

export function suscribirRealtime(onCambio, opciones = {}) {
  const { onEstado, onEtapaFinal } = opciones;
  const pendientes = new Set();
  let timer = null;

  function programarRefresco(tabla) {
    pendientes.add(tabla);
    if (timer) return;
    timer = setTimeout(async () => {
      const tablas = Array.from(pendientes);
      pendientes.clear();
      timer = null;
      await Promise.all(tablas.map((t) => CARGADORES[t] && CARGADORES[t]()));
      onCambio();
    }, 200);
  }

  const canal = supabase.channel("decero-db-changes");
  Object.keys(CARGADORES).forEach((tabla) => {
    canal.on("postgres_changes", { event: "*", schema: "public", table: tabla }, () => programarRefresco(tabla));
  });
  canal.on("broadcast", { event: EVENTO_ETAPA_FINAL }, ({ payload }) => {
    if (onEtapaFinal) onEtapaFinal(payload || {});
  });
  canal.subscribe((status) => {
    if (onEstado) onEstado(status);
  });
  canalPrincipal = canal;
  return canal;
}

export function olvidarCanalRealtime(canal) {
  if (canalPrincipal === canal) canalPrincipal = null;
}

// Si la tarjeta acaba de caer en la última columna, se les avisa al instante a
// los demás (y se recuerda aquí quién fue, porque quien manda el aviso no
// recibe su propio mensaje).
function avisarSiEsUltimaEtapa(cual, { id, estado, cliente }) {
  const cfg = TABLAS[cual];
  const fases = state[cfg.fasesKey];
  const ultima = fases && fases.length ? fases[fases.length - 1] : null;
  if (!ultima || estado !== ultima.id) return;
  const u = getUsuarioActual();
  const datos = {
    id,
    cliente,
    seccion: cfg.nombre,
    icono: cfg.icono,
    fase: ultima.nombre,
    autor: u ? u.nombre : "",
  };
  registrarAutorEtapaFinal(id, datos.autor);
  if (!canalPrincipal) return;
  try {
    Promise.resolve(canalPrincipal.send({ type: "broadcast", event: EVENTO_ETAPA_FINAL, payload: datos })).catch(() => {});
  } catch (e) {
    // El aviso instantáneo es un extra: si falla, los demás igual lo verán
    // cuando lleguen los datos nuevos.
  }
}

// ============================================================
// TABLEROS: crear / editar / mover / eliminar
// ============================================================
export async function crearPedido(cual, datos) {
  const cfg = TABLAS[cual];
  const ahora = new Date().toISOString();
  const primeraFase = (state[cfg.fasesKey][0] || { id: "Pedido" }).id;

  const { data: row, error } = await supabase
    .from(cfg.tabla)
    .insert({ ...pedidoToRow(cual, datos), estado: primeraFase, fecha_inicio: datos.fechaInicio || ahora })
    .select("id")
    .single();
  if (error) throw error;

  if (datos.items && datos.items.length) {
    const { error: errItems } = await supabase
      .from(cfg.tablaItems)
      .insert(datos.items.map((it) => itemToRow(cual, it, row.id)));
    if (errItems) throw errItems;
  }
  registrarLog(cfg.seccionLog, `Creó el pedido de "${datos.cliente.nombre}"`);
  await cargarTablero(cual);
}

export async function actualizarPedido(cual, id, datos) {
  const cfg = TABLAS[cual];
  const { error } = await supabase.from(cfg.tabla).update(pedidoToRow(cual, datos)).eq("id", id);
  if (error) throw error;

  // Las líneas se reemplazan enteras: es más simple y más seguro que ir
  // comparando cuáles cambiaron.
  const { error: errDel } = await supabase.from(cfg.tablaItems).delete().eq(cfg.fk, id);
  if (errDel) throw errDel;
  if (datos.items && datos.items.length) {
    const { error: errIns } = await supabase
      .from(cfg.tablaItems)
      .insert(datos.items.map((it) => itemToRow(cual, it, id)));
    if (errIns) throw errIns;
  }
  registrarLog(cfg.seccionLog, `Editó el pedido de "${datos.cliente.nombre}"`);
  await cargarTablero(cual);
}

export async function actualizarFase(cual, id, estado) {
  const cfg = TABLAS[cual];
  const p = state[cfg.stateKey].find((x) => x.id === id);
  const cliente = p ? p.cliente.nombre : "";
  await actualizarFila(cfg.tabla, id, { estado, fecha_estado: new Date().toISOString() });
  registrarLog(cfg.seccionLog, `Movió el pedido de "${cliente || id}" a "${estado}"`);
  avisarSiEsUltimaEtapa(cual, { id, estado, cliente });
  await cargarTablero(cual);
}

export async function eliminarPedido(cual, id) {
  const cfg = TABLAS[cual];
  const p = state[cfg.stateKey].find((x) => x.id === id);
  await supabase.from("pagos").delete().eq("entidad_tipo", cfg.entidad).eq("entidad_id", id);
  const { error } = await supabase.from(cfg.tabla).delete().eq("id", id);
  if (error) throw error;
  registrarLog(cfg.seccionLog, `Eliminó el pedido de "${p ? p.cliente.nombre : id}"`);
  await cargarTablero(cual);
}

// ============================================================
// 💰 ABONOS
// ============================================================
function clienteDeEntidad(entidadTipo, entidadId) {
  const cual = TABLERO_POR_ENTIDAD[entidadTipo];
  if (!cual) return entidadId;
  const p = state[TABLAS[cual].stateKey].find((x) => x.id === entidadId);
  return p ? p.cliente.nombre : entidadId;
}

export async function agregarPago(entidadTipo, entidadId, fecha, monto) {
  const { error } = await supabase
    .from("pagos")
    .insert({ entidad_tipo: entidadTipo, entidad_id: entidadId, fecha, monto });
  if (error) throw error;
  registrarLog("Abonos", `Registró un abono de $${monto} a "${clienteDeEntidad(entidadTipo, entidadId)}"`);
  await cargarTablero(TABLERO_POR_ENTIDAD[entidadTipo]);
}

// Elimina un abono: si es un pago posterior, borra la fila de `pagos`; si es el
// abono inicial (que vive en el propio pedido), lo pone en 0.
export async function eliminarAbono(entidadTipo, entidadId, pagoId) {
  const cual = TABLERO_POR_ENTIDAD[entidadTipo];
  const cliente = clienteDeEntidad(entidadTipo, entidadId);
  if (pagoId) {
    const { error } = await supabase.from("pagos").delete().eq("id", pagoId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from(TABLAS[cual].tabla).update({ abono: 0 }).eq("id", entidadId);
    if (error) throw error;
  }
  registrarLog("Abonos", `Eliminó un abono de "${cliente}"`);
  await cargarTablero(cual);
}

// ============================================================
// 📱 REDES SOCIALES
// ============================================================
export async function crearClienteRedes(datos) {
  const { error } = await supabase.from("redes_clientes").insert(redesToRow(datos));
  if (error) throw error;
  registrarLog("Redes", `Dio de alta a "${datos.cliente}" (${datos.plan})`);
  await cargarRedes();
}

export async function actualizarClienteRedes(id, datos) {
  const { error } = await supabase.from("redes_clientes").update(redesToRow(datos)).eq("id", id);
  if (error) throw error;
  registrarLog("Redes", `Editó la cuenta de "${datos.cliente}"`);
  await cargarRedes();
}

export async function eliminarClienteRedes(id) {
  const c = state.redes.find((x) => x.id === id);
  const { error } = await supabase.from("redes_clientes").delete().eq("id", id);
  if (error) throw error;
  registrarLog("Redes", `Eliminó la cuenta de "${c ? c.cliente : id}"`);
  await Promise.all([cargarRedes(), cargarMensualidades()]);
}

// Genera (o actualiza) la mensualidad de un cliente para un mes concreto.
export async function guardarMensualidad(redesId, periodo, datos) {
  const fila = {
    redes_id: redesId,
    periodo,
    monto: datos.monto || 0,
    pagado: !!datos.pagado,
    fecha_pago: datos.pagado ? datos.fechaPago || new Date().toISOString() : null,
    entregado: datos.entregado || {},
    notas: datos.notas || null,
  };
  const { error } = await supabase.from("redes_mensualidades").upsert(fila, { onConflict: "redes_id,periodo" });
  if (error) throw error;
  const c = state.redes.find((x) => x.id === redesId);
  registrarLog("Redes", `${datos.pagado ? "Marcó como pagada" : "Registró"} la mensualidad ${periodo} de "${c ? c.cliente : redesId}"`);
  await cargarMensualidades();
}

export async function eliminarMensualidad(id) {
  const { error } = await supabase.from("redes_mensualidades").delete().eq("id", id);
  if (error) throw error;
  registrarLog("Redes", "Eliminó una mensualidad");
  await cargarMensualidades();
}

// ============================================================
// 👤 USUARIOS
//
// Las altas, bajas y cambios de código NO se hacen desde aquí directamente:
// tocan las cuentas de autenticación, y eso exige la clave secreta del
// proyecto, que no puede estar en el navegador. Se llaman funciones de la base
// de datos que comprueban que quien las invoca es administrador.
// ============================================================
export async function cargarUsuarios() {
  const { data, error } = await supabase
    .from("usuarios")
    .select("*")
    .order("creado_at", { ascending: true });
  if (error) {
    state.usuarios = [];
    return state.usuarios;
  }
  state.usuarios = (data || []).map((u) => ({
    id: u.id,
    email: u.email,
    nombre: u.nombre,
    rol: u.rol,
    activo: !!u.activo,
    creado: u.creado_at,
  }));
  return state.usuarios;
}

// Las funciones devuelven el mensaje de error tal cual lo escribe la base de
// datos ("Debe quedar al menos un Super Admin activo", etc.), que ya está
// redactado para que lo lea una persona.
function lanzarRpc(error) {
  if (!error) return;
  throw new Error(error.message || "No se pudo completar la operación.");
}

export async function crearUsuario({ email, codigo, nombre, rol }) {
  const { error } = await supabase.rpc("decero_crear_usuario", {
    p_email: email,
    p_codigo: codigo,
    p_nombre: nombre,
    p_rol: rol,
  });
  lanzarRpc(error);
  registrarLog("Usuarios", `Dio de alta a "${nombre}" (${rol})`);
  await cargarUsuarios();
}

export async function actualizarUsuario(id, { nombre, rol, activo }) {
  const { error } = await supabase.rpc("decero_actualizar_usuario", {
    p_id: id,
    p_nombre: nombre,
    p_rol: rol,
    p_activo: activo,
  });
  lanzarRpc(error);
  registrarLog("Usuarios", `Editó a "${nombre}" (${rol}${activo ? "" : ", desactivado"})`);
  await cargarUsuarios();
}

export async function cambiarCodigoUsuario(id, codigo) {
  const { error } = await supabase.rpc("decero_cambiar_codigo", { p_id: id, p_codigo: codigo });
  lanzarRpc(error);
  const u = state.usuarios.find((x) => x.id === id);
  registrarLog("Usuarios", `Cambió el código de acceso de "${u ? u.nombre : id}"`);
}

export async function eliminarUsuario(id) {
  const u = state.usuarios.find((x) => x.id === id);
  const { error } = await supabase.rpc("decero_eliminar_usuario", { p_id: id });
  lanzarRpc(error);
  registrarLog("Usuarios", `Eliminó la cuenta de "${u ? u.nombre : id}"`);
  await cargarUsuarios();
}

// ============================================================
// 🗑️ PÉRDIDAS Y PRUEBAS
// ============================================================
function perdidaToRow(d) {
  return {
    fecha: d.fecha,
    tipo: d.tipo,
    area: d.area,
    descripcion: d.descripcion || null,
    cantidad: d.cantidad,
    costo_unitario: d.costoUnitario,
  };
}

export async function crearPerdida(datos) {
  const { error } = await supabase.from("perdidas").insert(perdidaToRow(datos));
  if (error) throw error;
  registrarLog("Pérdidas", `Registró una ${datos.tipo === "prueba" ? "prueba" : "pérdida"}${datos.descripcion ? ` (${datos.descripcion})` : ""}`);
  await cargarPerdidas();
}

export async function actualizarPerdida(id, datos) {
  const { error } = await supabase.from("perdidas").update(perdidaToRow(datos)).eq("id", id);
  if (error) throw error;
  await cargarPerdidas();
}

export async function eliminarPerdida(id) {
  const { error } = await supabase.from("perdidas").delete().eq("id", id);
  if (error) throw error;
  registrarLog("Pérdidas", "Eliminó un registro de pérdida/prueba");
  await cargarPerdidas();
}

// ============================================================
// 📝 NOTAS COMPARTIDAS
// ============================================================
export async function cargarNotas() {
  const { data, error } = await supabase.from("notas_config").select("*").eq("id", 1).maybeSingle();
  if (error) throw error;
  state.notas = data ? data.contenido || "" : "";
  return state.notas;
}
export async function guardarNotas(texto, autor) {
  const { error } = await supabase
    .from("notas_config")
    .upsert({ id: 1, contenido: texto, actualizado_at: new Date().toISOString(), actualizado_por: autor });
  if (error) throw error;
  state.notas = texto;
}
export function suscribirNotas(cb) {
  const canal = supabase.channel("decero-notas");
  canal.on("postgres_changes", { event: "*", schema: "public", table: "notas_config" }, (payload) => {
    if (payload.new) state.notas = payload.new.contenido || "";
    cb(payload.new || {});
  });
  canal.subscribe();
  return canal;
}

// ============================================================
// 📋 LISTAS PERSONALES
// La base de datos (RLS) solo devuelve las del usuario con la sesión abierta,
// así que aquí no hace falta filtrar por usuario.
// ============================================================
function normalizarLista(row) {
  return { id: row.id, titulo: row.titulo || "", items: Array.isArray(row.items) ? row.items : [] };
}

export async function cargarListas() {
  const { data, error } = await supabase.from("listas_personales").select("*").order("creado_at", { ascending: true });
  if (error) throw error;
  state.listas = (data || []).map(normalizarLista);
  return state.listas;
}

export async function crearLista(titulo) {
  // usuario_id lo pone la base de datos (default auth.uid()).
  const { data, error } = await supabase.from("listas_personales").insert({ titulo }).select().single();
  if (error) throw error;
  const lista = normalizarLista(data);
  state.listas.push(lista);
  return lista;
}

export async function guardarLista(id, { titulo, items }) {
  const { error } = await supabase
    .from("listas_personales")
    .update({ titulo, items, actualizado_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function borrarLista(id) {
  const { error } = await supabase.from("listas_personales").delete().eq("id", id);
  if (error) throw error;
  state.listas = state.listas.filter((l) => l.id !== id);
}

// ============================================================
// 💬 CHAT DEL EQUIPO
// ============================================================
export async function cargarMensajes() {
  const { data, error } = await supabase
    .from("mensajes")
    .select("*")
    .order("creado_at", { ascending: true })
    .limit(300);
  if (error) throw error;
  state.mensajes = data || [];
  return state.mensajes;
}
export async function enviarMensaje(autor, texto) {
  const { error } = await supabase.from("mensajes").insert({ autor, texto });
  if (error) throw error;
}
export function suscribirChat(cb) {
  const canal = supabase.channel("decero-chat");
  canal.on("postgres_changes", { event: "INSERT", schema: "public", table: "mensajes" }, (payload) => {
    if (payload.new) {
      state.mensajes.push(payload.new);
      cb(payload.new);
    }
  });
  canal.subscribe();
  return canal;
}

// ============================================================
// 💲 PRECIOS
// ============================================================
export async function guardarPrecios(precios) {
  const { error } = await supabase.from("precios_config").upsert({ id: 1, data: precios });
  if (error) throw error;
  state.precios = precios;
  registrarLog("Sistema", "Actualizó la lista de precios");
}

// ============================================================
// IMPORTAR RESPALDO
// Acepta el mismo JSON que produce "Exportar" en ⚙️ Datos.
// ============================================================
export async function importarRespaldo({ arreglos, camisas, sublimacion, redes, mensualidades, perdidas }) {
  const cuentas = { arreglos: 0, camisas: 0, sublimacion: 0, redes: 0, mensualidades: 0, perdidas: 0 };

  for (const cual of ["arreglos", "camisas", "sublimacion"]) {
    const lista = { arreglos, camisas, sublimacion }[cual] || [];
    const cfg = TABLAS[cual];
    for (const p of lista) {
      const { data: row, error } = await supabase
        .from(cfg.tabla)
        .insert({
          ...pedidoToRow(cual, p),
          estado: p.estado || "Pedido",
          fecha_estado: p.fechaEstado || null,
          creado_at: p.creado || new Date().toISOString(),
        })
        .select("id")
        .single();
      if (error) throw error;
      if (p.items && p.items.length) {
        const { error: e2 } = await supabase.from(cfg.tablaItems).insert(p.items.map((it) => itemToRow(cual, it, row.id)));
        if (e2) throw e2;
      }
      if (p.pagos && p.pagos.length) {
        await supabase
          .from("pagos")
          .insert(p.pagos.map((pg) => ({ entidad_tipo: cfg.entidad, entidad_id: row.id, fecha: pg.fecha, monto: pg.monto })));
      }
      cuentas[cual]++;
    }
  }

  // Las mensualidades apuntan al cliente por id; al reinsertar cambia, así que
  // se guarda la equivalencia entre el id viejo y el nuevo.
  const idsRedes = new Map();
  for (const c of redes || []) {
    const { data: row, error } = await supabase
      .from("redes_clientes")
      .insert({ ...redesToRow(c), creado_at: c.creado || new Date().toISOString() })
      .select("id")
      .single();
    if (error) throw error;
    idsRedes.set(c.id, row.id);
    cuentas.redes++;
  }
  for (const m of mensualidades || []) {
    const nuevoId = idsRedes.get(m.redesId);
    if (!nuevoId) continue; // mensualidad huérfana: sin su cliente no significa nada
    await supabase.from("redes_mensualidades").insert({
      redes_id: nuevoId,
      periodo: m.periodo,
      monto: m.monto || 0,
      pagado: !!m.pagado,
      fecha_pago: m.fechaPago || null,
      entregado: m.entregado || {},
      notas: m.notas || null,
    });
    cuentas.mensualidades++;
  }

  for (const p of perdidas || []) {
    await supabase.from("perdidas").insert({ ...perdidaToRow(p), creado_at: p.creado || new Date().toISOString() });
    cuentas.perdidas++;
  }

  registrarLog(
    "Sistema",
    `Importó datos: ${cuentas.arreglos} arreglos, ${cuentas.camisas} camisas, ${cuentas.sublimacion} sublimación, ` +
      `${cuentas.redes} clientes de redes, ${cuentas.perdidas} pérdidas`
  );
  await cargarTodo();
  return cuentas;
}

// ============================================================
// BORRAR TODO
// ============================================================
const NINGUNO = "00000000-0000-0000-0000-000000000000";

export async function borrarTodo() {
  await registrarLog("Sistema", "⚠️ Borró TODOS los datos");
  // Primero lo que depende de otras tablas, después las principales.
  for (const t of ["pagos", "arreglo_items", "camisa_items", "sublimacion_items", "redes_mensualidades"]) {
    await supabase.from(t).delete().neq("id", NINGUNO);
  }
  for (const t of ["arreglos", "camisas", "sublimacion", "redes_clientes", "perdidas"]) {
    await supabase.from(t).delete().neq("id", NINGUNO);
  }
  await cargarTodo();
}
