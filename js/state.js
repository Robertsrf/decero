import { redondear2, sumPagos, fmtNum, money, clavePeriodoMes } from "./utils.js";

// ============================================================
// CATÁLOGOS DEL NEGOCIO
// ============================================================

// --- 🎁 Arreglos, detalles y regalos ---
export const TIPOS_ARREGLO = [
  "arreglo_floral",
  "ramo",
  "caja_detalle",
  "desayuno",
  "globos",
  "peluche",
  "chocolates",
  "personalizado",
  "otro",
];
export const TIPO_ARREGLO_LABEL = {
  arreglo_floral: "💐 Arreglo floral",
  ramo: "🌹 Ramo",
  caja_detalle: "🎁 Caja / detalle",
  desayuno: "🥐 Desayuno sorpresa",
  globos: "🎈 Globos",
  peluche: "🧸 Peluche",
  chocolates: "🍫 Chocolates",
  personalizado: "✨ Personalizado",
  otro: "📦 Otro",
};

export const OCASIONES = [
  "cumpleanos",
  "aniversario",
  "grado",
  "amor_amistad",
  "dia_madre",
  "dia_padre",
  "nacimiento",
  "corporativo",
  "otro",
];
export const OCASION_LABEL = {
  cumpleanos: "🎂 Cumpleaños",
  aniversario: "💞 Aniversario",
  grado: "🎓 Grado",
  amor_amistad: "💝 Amor y amistad",
  dia_madre: "🌷 Día de la madre",
  dia_padre: "👔 Día del padre",
  nacimiento: "🍼 Nacimiento",
  corporativo: "🏢 Corporativo",
  otro: "🎊 Otra ocasión",
};

export const ENTREGA_LABEL = { retira: "🏪 Retira en tienda", delivery: "🛵 Delivery" };

// --- 👕 Camisas (full print) ---
export const TECNICAS_CAMISA = ["full_print", "dtf", "sublimacion_parcial", "vinil"];
export const TECNICA_CAMISA_LABEL = {
  full_print: "🎨 Full print",
  dtf: "🎽 DTF",
  sublimacion_parcial: "🖨️ Sublimación parcial",
  vinil: "✂️ Vinil textil",
};
export const TALLAS_JOVEN = ["2", "4", "6", "8", "10", "12", "14", "16"];
export const TALLAS_ADULTO = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];
export const GENEROS = ["Niño", "Niña", "Dama", "Caballero", "Unisex"];
export function tallasPorGenero(genero) {
  return genero === "Niño" || genero === "Niña" ? TALLAS_JOVEN : TALLAS_ADULTO;
}

// --- ☕ Sublimación (por unidad, no por m²) ---
export const ARTICULOS_SUBLIMACION = [
  "taza_11",
  "taza_magica",
  "taza_termica",
  "termo",
  "llavero",
  "filtro",
  "gorra",
  "mousepad",
  "rompecabezas",
  "plato",
  "cojin",
  "otro",
];
export const ARTICULO_SUBLIMACION_LABEL = {
  taza_11: "☕ Taza 11 oz",
  taza_magica: "🪄 Taza mágica",
  taza_termica: "🥤 Taza térmica",
  termo: "🧃 Termo",
  llavero: "🔑 Llavero",
  filtro: "🖼️ Filtro",
  gorra: "🧢 Gorra",
  mousepad: "🖱️ Mousepad",
  rompecabezas: "🧩 Rompecabezas",
  plato: "🍽️ Plato",
  cojin: "🛋️ Cojín",
  otro: "📦 Otro",
};

// --- 📱 Redes sociales ---
export const PLANES_REDES = ["basico", "intermedio", "premium", "personalizado"];
export const PLAN_REDES_LABEL = {
  basico: "🥉 Básico",
  intermedio: "🥈 Intermedio",
  premium: "🥇 Premium",
  personalizado: "🛠️ Personalizado",
};
export const ESTADOS_REDES = ["activo", "pausado", "finalizado"];
export const ESTADO_REDES_LABEL = {
  activo: "🟢 Activo",
  pausado: "🟡 Pausado",
  finalizado: "⚪ Finalizado",
};
export const REDES_DISPONIBLES = ["instagram", "facebook", "tiktok", "whatsapp", "x", "linkedin", "youtube"];
export const RED_LABEL = {
  instagram: "📸 Instagram",
  facebook: "👍 Facebook",
  tiktok: "🎵 TikTok",
  whatsapp: "💬 WhatsApp",
  x: "✖️ X",
  linkedin: "💼 LinkedIn",
  youtube: "▶️ YouTube",
};
// Lo que se compromete a entregar cada mes.
export const TIPOS_ENTREGABLE = ["posts", "reels", "historias", "disenos", "videos"];
export const ENTREGABLE_LABEL = {
  posts: "🖼️ Posts",
  reels: "🎬 Reels",
  historias: "⏱️ Historias",
  disenos: "🎨 Diseños",
  videos: "📹 Videos",
};

// --- 🗑️ Pérdidas y pruebas ---
export const TIPO_PERDIDA_LABEL = { perdida: "🗑️ Pérdida", prueba: "🧪 Prueba" };
export const AREAS_PERDIDA = ["arreglos", "camisas", "sublimacion", "redes", "otro"];
export const AREA_PERDIDA_LABEL = {
  arreglos: "🎁 Arreglos",
  camisas: "👕 Camisas",
  sublimacion: "☕ Sublimación",
  redes: "📱 Redes",
  otro: "📦 Otro",
};

// ============================================================
// FASES POR DEFECTO DE LOS TABLEROS
// El `id` es el valor que se guarda en la columna `estado`, así que no cambia
// aunque le cambien el nombre visible a la columna.
// ============================================================
export const FASES_ARREGLOS_DEFECTO = [
  { id: "Pedido", nombre: "Pedido", color: "#9CA3AF" },
  { id: "Diseño", nombre: "Diseño", color: "#FFEE00" },
  { id: "Armado", nombre: "Armado", color: "#F59E0B" },
  { id: "Listo", nombre: "Listo", color: "#38BDF8" },
  { id: "Entregado", nombre: "Entregado", color: "#22C55E" },
];
export const FASES_CAMISAS_DEFECTO = [
  { id: "Pedido", nombre: "Pedido", color: "#9CA3AF" },
  { id: "Diseño", nombre: "Diseño", color: "#FFEE00" },
  { id: "Impresión", nombre: "Impresión", color: "#38BDF8" },
  { id: "Confección", nombre: "Confección", color: "#F59E0B" },
  { id: "Entregado", nombre: "Entregado", color: "#22C55E" },
];
export const FASES_SUBLIMACION_DEFECTO = [
  { id: "Pedido", nombre: "Pedido", color: "#9CA3AF" },
  { id: "Diseño", nombre: "Diseño", color: "#FFEE00" },
  { id: "Prensado", nombre: "Prensado", color: "#F59E0B" },
  { id: "Entregado", nombre: "Entregado", color: "#22C55E" },
];

// ============================================================
// METAS DE PRODUCCIÓN
// Las cinco cosas que Decero mide: lo que sale de cada taller, los clientes de
// redes que se mantienen activos y el dinero facturado.
// ============================================================
export const CLAVES_META = ["arreglos", "camisas", "piezas", "redes", "ingresos"];

export function metasVacias() {
  const base = {};
  CLAVES_META.forEach((k) => (base[k] = { semana: 0, mes: 0 }));
  return base;
}

export function normalizarMetas(data) {
  const base = metasVacias();
  if (!data || typeof data !== "object") return base;
  CLAVES_META.forEach((k) => {
    const v = data[k] || {};
    base[k] = { semana: Number(v.semana) || 0, mes: Number(v.mes) || 0 };
  });
  return base;
}

export function tieneAlgunaMeta(metas) {
  if (!metas) return false;
  return CLAVES_META.some((k) => (metas[k] && (metas[k].semana > 0 || metas[k].mes > 0)));
}

// ============================================================
// ESTADO EN MEMORIA
// ============================================================
export const state = {
  // Cuentas del equipo (👤 Usuarios). Se administran desde la app.
  usuarios: [],
  arreglos: [],
  camisas: [],
  sublimacion: [],
  redes: [],
  mensualidades: [],
  perdidas: [],
  precios: { secciones: [{ titulo: "Precios", filas: [] }] },
  notas: "",
  // Listas personales del usuario que tiene la sesión abierta (nadie más las ve).
  listas: [],
  mensajes: [],
  logs: [],
  fasesArreglos: FASES_ARREGLOS_DEFECTO.map((f) => ({ ...f })),
  fasesCamisas: FASES_CAMISAS_DEFECTO.map((f) => ({ ...f })),
  fasesSublimacion: FASES_SUBLIMACION_DEFECTO.map((f) => ({ ...f })),
  metas: metasVacias(),
  // [{ periodo: "semana" | "mes", clave: "2026-08-10" | "2026-08", metas: {...} }]
  metasHistorial: [],
};

// ============================================================
// TABLEROS: acceso genérico a las tres áreas con fases
// ============================================================
export const TABLEROS = {
  arreglos: {
    clave: "arreglos",
    icono: "🎁",
    nombre: "Arreglos y regalos",
    tab: "arreglos",
    entidad: "arreglo",
    lista: () => state.arreglos,
    fases: () => state.fasesArreglos,
    cliente: (x) => (x.cliente ? x.cliente.nombre : ""),
  },
  camisas: {
    clave: "camisas",
    icono: "👕",
    nombre: "Camisas",
    tab: "camisas",
    entidad: "camisa",
    lista: () => state.camisas,
    fases: () => state.fasesCamisas,
    cliente: (x) => (x.cliente ? x.cliente.nombre : ""),
  },
  sublimacion: {
    clave: "sublimacion",
    icono: "☕",
    nombre: "Sublimación",
    tab: "sublimacion",
    entidad: "sublimacion",
    lista: () => state.sublimacion,
    fases: () => state.fasesSublimacion,
    cliente: (x) => (x.cliente ? x.cliente.nombre : ""),
  },
};

export function fasesDe(cual) {
  const t = TABLEROS[cual];
  return t ? t.fases() : [];
}
export function faseFinal(cual) {
  const f = fasesDe(cual);
  return f.length ? f[f.length - 1].id : "Entregado";
}
export function colorFase(cual, id) {
  const f = fasesDe(cual).find((x) => x.id === id);
  return f ? f.color : "#9CA3AF";
}
export function nombreFase(cual, id) {
  const f = fasesDe(cual).find((x) => x.id === id);
  return f ? f.nombre : id;
}

// ============================================================
// CÁLCULOS COMPARTIDOS
// Los tres tableros tienen la misma forma: líneas con cantidad × precio, abono
// inicial y una lista de abonos posteriores.
// ============================================================
export function totalUnidades(pedido) {
  return (pedido.items || []).reduce((s, it) => s + (Number(it.cantidad) || 0), 0);
}

// Los arreglos suman el delivery aparte de las líneas; los demás no lo tienen.
export function extrasPedido(pedido) {
  if (pedido.entregaTipo === "delivery") return redondear2(Number(pedido.costoDelivery) || 0);
  return 0;
}

export function totalPedido(pedido) {
  const lineas = (pedido.items || []).reduce(
    (s, it) => s + (Number(it.cantidad) || 0) * (Number(it.precioUnitario) || 0),
    0
  );
  return redondear2(lineas + extrasPedido(pedido));
}

export function totalAbonado(pedido) {
  return redondear2(Number(pedido.abono || 0) + sumPagos(pedido.pagos));
}

export function saldoPendiente(pedido) {
  return redondear2(totalPedido(pedido) - totalAbonado(pedido));
}

export function estaPagado(pedido) {
  return saldoPendiente(pedido) <= 0;
}

export function historialPagos(pedido, entidadTipo) {
  const historial = [];
  if (Number(pedido.abono) > 0) {
    historial.push({
      fecha: pedido.creado,
      monto: Number(pedido.abono),
      nota: "Abono inicial",
      entidadTipo,
      entidadId: pedido.id,
      pagoId: null,
    });
  }
  (pedido.pagos || []).forEach((pg) =>
    historial.push({ fecha: pg.fecha, monto: Number(pg.monto), nota: "Abono", entidadTipo, entidadId: pedido.id, pagoId: pg.id })
  );
  return historial.sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
}

export function diasProduccion(pedido, cual) {
  // Solo tiene sentido para lo que ya llegó a la fase final.
  if (pedido.estado !== faseFinal(cual)) return null;
  const ini = pedido.fechaInicio || pedido.creado;
  const fin = pedido.fechaEstado;
  if (!ini || !fin) return null;
  return Math.round((new Date(fin) - new Date(ini)) / (1000 * 60 * 60 * 24));
}

export function fechaFaseActual(pedido) {
  return pedido.fechaEstado || pedido.fechaInicio || pedido.creado;
}

// El dato que se destaca en cada tarjeta: cuántas piezas y de qué.
export function datoPrincipalArreglo(a) {
  const n = totalUnidades(a);
  const tipos = new Set((a.items || []).map((it) => it.tipo));
  const detalle = tipos.size === 1 ? TIPO_ARREGLO_LABEL[[...tipos][0]] || "" : `${tipos.size} tipos`;
  return { icono: "🎁", valor: fmtNum(n), unidad: n === 1 ? "pieza" : "piezas", detalle };
}
export function datoPrincipalCamisa(c) {
  const n = totalUnidades(c);
  return {
    icono: "👕",
    valor: fmtNum(n),
    unidad: n === 1 ? "camisa" : "camisas",
    detalle: TECNICA_CAMISA_LABEL[c.tecnica] || "",
  };
}
export function datoPrincipalSublimacion(s) {
  const n = totalUnidades(s);
  const arts = new Set((s.items || []).map((it) => it.articulo));
  const detalle = arts.size === 1 ? ARTICULO_SUBLIMACION_LABEL[[...arts][0]] || "" : `${arts.size} artículos`;
  return { icono: "☕", valor: fmtNum(n), unidad: n === 1 ? "pieza" : "piezas", detalle };
}

// Resumen legible de las líneas (ficha del cliente, PDF).
export function resumenItems(pedido, etiquetas, campo) {
  return (pedido.items || [])
    .map((it) => `${fmtNum(it.cantidad)}× ${etiquetas[it[campo]] || it[campo]}`)
    .join(" · ");
}

// ============================================================
// 📱 REDES SOCIALES
// ============================================================
export function mensualidadesDe(redesId) {
  return state.mensualidades
    .filter((m) => m.redesId === redesId)
    .sort((a, b) => b.periodo.localeCompare(a.periodo));
}

export function mensualidadDelPeriodo(redesId, periodo) {
  return state.mensualidades.find((m) => m.redesId === redesId && m.periodo === periodo) || null;
}

export function deudaRedes(cliente) {
  return redondear2(
    mensualidadesDe(cliente.id)
      .filter((m) => !m.pagado)
      .reduce((s, m) => s + Number(m.monto || 0), 0)
  );
}

export function cobradoRedes(cliente) {
  return redondear2(
    mensualidadesDe(cliente.id)
      .filter((m) => m.pagado)
      .reduce((s, m) => s + Number(m.monto || 0), 0)
  );
}

export function facturadoRedes(cliente) {
  return redondear2(mensualidadesDe(cliente.id).reduce((s, m) => s + Number(m.monto || 0), 0));
}

// ¿Ya está generada la mensualidad de este mes? (para avisar de lo que falta cobrar)
export function faltaMensualidadDelMes(cliente, hoy = new Date()) {
  if (cliente.estado !== "activo") return false;
  return !mensualidadDelPeriodo(cliente.id, clavePeriodoMes(hoy));
}

// Total comprometido al mes: lo que suma el plan de cada cliente activo.
export function totalComprometidoRedes() {
  return redondear2(
    state.redes.filter((c) => c.estado === "activo").reduce((s, c) => s + Number(c.montoMensual || 0), 0)
  );
}

// Cuántas piezas de contenido se entregaron en un rango [desde, hasta).
export function contenidoEntregadoEntre(desde, hasta) {
  let total = 0;
  state.mensualidades.forEach((m) => {
    const [a, mes] = m.periodo.split("-").map(Number);
    if (!a || !mes) return;
    const f = new Date(a, mes - 1, 1);
    if (f < desde || f >= hasta) return;
    TIPOS_ENTREGABLE.forEach((k) => (total += Number((m.entregado || {})[k]) || 0));
  });
  return total;
}

export function totalEntregables(obj) {
  return TIPOS_ENTREGABLE.reduce((s, k) => s + (Number((obj || {})[k]) || 0), 0);
}

// ============================================================
// 🗑️ PÉRDIDAS
// ============================================================
export function totalPerdida(p) {
  return redondear2((Number(p.cantidad) || 0) * (Number(p.costoUnitario) || 0));
}

// ============================================================
// AGENDA / ENTREGAS (calendario y campana de avisos)
// ============================================================
export const AVISO_DIAS_DEFECTO = 3;

export function agendaItems() {
  const items = [];
  const empujar = (cual, lista, icono, seccion) => {
    const final = faseFinal(cual);
    lista.forEach((p) => {
      if (!p.fechaEntrega || p.estado === final) return;
      items.push({
        tipo: cual,
        icono,
        seccion,
        id: p.id,
        cliente: p.cliente.nombre,
        fechaEntrega: p.fechaEntrega,
        avisoDias: p.avisoDias == null ? AVISO_DIAS_DEFECTO : p.avisoDias,
        saldo: Math.max(saldoPendiente(p), 0),
        estado: p.estado,
      });
    });
  };
  empujar("arreglos", state.arreglos, "🎁", "Arreglos y regalos");
  empujar("camisas", state.camisas, "👕", "Camisas");
  empujar("sublimacion", state.sublimacion, "☕", "Sublimación");

  // Los cortes de las mensualidades de redes también son una fecha que cumplir.
  const hoy = new Date();
  state.redes.forEach((c) => {
    if (c.estado !== "activo") return;
    const dia = Math.min(Math.max(Number(c.diaCorte) || 1, 1), 28);
    let corte = new Date(hoy.getFullYear(), hoy.getMonth(), dia);
    if (corte < new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) {
      corte = new Date(hoy.getFullYear(), hoy.getMonth() + 1, dia);
    }
    const mens = mensualidadDelPeriodo(c.id, clavePeriodoMes(corte));
    if (mens && mens.pagado) return; // ese mes ya está cobrado
    items.push({
      tipo: "redes",
      icono: "📱",
      seccion: "Redes sociales",
      id: c.id,
      cliente: c.cliente,
      fechaEntrega: corte.toISOString(),
      avisoDias: AVISO_DIAS_DEFECTO,
      saldo: Number(c.montoMensual || 0),
      estado: "Corte de mes",
    });
  });
  return items;
}

// Días de calendario entre hoy (00:00) y la fecha dada (00:00). Negativo = vencido.
export function diasHastaEntrega(fechaISO, hoy = new Date()) {
  const h = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const f = new Date(fechaISO);
  const fd = new Date(f.getFullYear(), f.getMonth(), f.getDate());
  return Math.round((fd - h) / 86400000);
}

export function notificacionesEntrega(hoy = new Date()) {
  return agendaItems()
    .map((it) => ({ ...it, dias: diasHastaEntrega(it.fechaEntrega, hoy) }))
    .filter((it) => it.dias <= it.avisoDias)
    .sort((a, b) => a.dias - b.dias);
}

// ============================================================
// 💲 PRECIOS (tarjeta de referencia)
// ============================================================
export function migrarPrecios(raw) {
  if (raw && Array.isArray(raw.secciones) && raw.secciones.length) return raw;
  return {
    secciones: [
      { titulo: "🎁 Arreglos y regalos", filas: [] },
      { titulo: "👕 Camisas (full print)", filas: [] },
      { titulo: "☕ Sublimación", filas: [] },
      { titulo: "📱 Planes de redes", filas: [] },
    ],
  };
}

// ============================================================
// 📇 CLIENTES AGREGADOS (una ficha por persona, con las cuatro áreas)
// ============================================================
export function obtenerClientesAgregados() {
  const mapa = new Map();
  function getEntry(nombreRaw) {
    const nombre = (nombreRaw || "").trim();
    if (!nombre) return null;
    const key = nombre.toLowerCase();
    if (!mapa.has(key)) {
      mapa.set(key, { key, nombre, telefono: "", arreglos: [], camisas: [], sublimacion: [], redes: [] });
    }
    return mapa.get(key);
  }

  [
    ["arreglos", state.arreglos],
    ["camisas", state.camisas],
    ["sublimacion", state.sublimacion],
  ].forEach(([campo, lista]) => {
    lista.forEach((p) => {
      const entry = getEntry(p.cliente.nombre);
      if (!entry) return;
      entry[campo].push(p);
      if (p.cliente.telefono) entry.telefono = p.cliente.telefono;
    });
  });

  state.redes.forEach((c) => {
    const entry = getEntry(c.cliente);
    if (!entry) return;
    entry.redes.push(c);
    if (c.telefono) entry.telefono = c.telefono;
  });

  return Array.from(mapa.values()).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

// Deuda total de un cliente, sumando las cuatro áreas.
export function deudaCliente(c) {
  const porArea = {
    arreglos: c.arreglos.reduce((s, p) => s + Math.max(saldoPendiente(p), 0), 0),
    camisas: c.camisas.reduce((s, p) => s + Math.max(saldoPendiente(p), 0), 0),
    sublimacion: c.sublimacion.reduce((s, p) => s + Math.max(saldoPendiente(p), 0), 0),
    redes: c.redes.reduce((s, r) => s + deudaRedes(r), 0),
  };
  porArea.total = redondear2(porArea.arreglos + porArea.camisas + porArea.sublimacion + porArea.redes);
  return porArea;
}

export function facturadoCliente(c) {
  const facturado =
    c.arreglos.reduce((s, p) => s + totalPedido(p), 0) +
    c.camisas.reduce((s, p) => s + totalPedido(p), 0) +
    c.sublimacion.reduce((s, p) => s + totalPedido(p), 0) +
    c.redes.reduce((s, r) => s + facturadoRedes(r), 0);
  const cobrado =
    c.arreglos.reduce((s, p) => s + totalAbonado(p), 0) +
    c.camisas.reduce((s, p) => s + totalAbonado(p), 0) +
    c.sublimacion.reduce((s, p) => s + totalAbonado(p), 0) +
    c.redes.reduce((s, r) => s + cobradoRedes(r), 0);
  return { facturado: redondear2(facturado), cobrado: redondear2(cobrado) };
}

// Texto corto con el dinero de un pedido (se usa en varias listas).
export function lineaDinero(pedido) {
  return `${money(totalPedido(pedido))} · abonado ${money(totalAbonado(pedido))}`;
}
