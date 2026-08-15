// 📊 Estadísticas de las cuatro áreas.
//
// Los gráficos leen sus colores del CSS, así que al cambiar de tema se
// repintan solos con los tonos correctos (ver `alCambiarTema` al final).
import {
  state,
  faseFinal,
  totalPedido,
  totalAbonado,
  saldoPendiente,
  totalUnidades,
  diasProduccion,
  totalPerdida,
  facturadoRedes,
  cobradoRedes,
  deudaRedes,
  totalComprometidoRedes,
  totalEntregables,
  OCASIONES,
  OCASION_LABEL,
  TIPOS_ARREGLO,
  TIPO_ARREGLO_LABEL,
  ARTICULOS_SUBLIMACION,
  ARTICULO_SUBLIMACION_LABEL,
  TECNICAS_CAMISA,
  TECNICA_CAMISA_LABEL,
  GENEROS,
  PLANES_REDES,
  PLAN_REDES_LABEL,
  REDES_DISPONIBLES,
  RED_LABEL,
  AREAS_PERDIDA,
  AREA_PERDIDA_LABEL,
  TIPOS_ENTREGABLE,
} from "../state.js";
import { money, fmtNum, statCard, cssVar } from "../utils.js";
import { alCambiarTema } from "../tema.js";

// El amarillo de la marca va primero; el resto son tonos que se distinguen
// bien entre sí y sobre los dos fondos.
const PALETA = ["#FFEE00", "#38BDF8", "#22C55E", "#F97316", "#A855F7", "#EC4899", "#14B8A6", "#94A3B8"];
const AMARILLO = "#FFEE00";

const charts = {};

function pintar(canvasId, config) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  if (charts[canvasId]) charts[canvasId].destroy();
  charts[canvasId] = new Chart(canvas.getContext("2d"), config);
}

// Opciones comunes: rejilla y textos del tema activo.
function ejes({ dinero = false, horizontal = false, enteros = false } = {}) {
  const grid = { color: cssVar("--grid-chart", "#E6E6E2") };
  const valor = {
    beginAtZero: true,
    grid,
    ticks: dinero ? { callback: (v) => "$" + v } : enteros ? { precision: 0 } : {},
  };
  return horizontal ? { x: valor, y: { grid: { display: false } } } : { x: { grid: { display: false } }, y: valor };
}

function leyenda(mostrar = true) {
  return { display: mostrar, position: "bottom", labels: { usePointStyle: true, boxWidth: 8, padding: 14 } };
}

function barras(canvasId, labels, data, { color = AMARILLO, dinero = false, horizontal = false, enteros = false, etiqueta = "" } = {}) {
  pintar(canvasId, {
    type: "bar",
    data: { labels, datasets: [{ label: etiqueta || (dinero ? "$" : "cantidad"), data, backgroundColor: color, borderRadius: 6, maxBarThickness: 34 }] },
    options: {
      indexAxis: horizontal ? "y" : "x",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: dinero ? { callbacks: { label: (ctx) => money(ctx.raw) } } : {},
      },
      scales: ejes({ dinero, horizontal, enteros }),
    },
  });
}

function dona(canvasId, labels, data, { dinero = false, unidad = "" } = {}) {
  pintar(canvasId, {
    type: "doughnut",
    data: {
      labels,
      datasets: [{ data, backgroundColor: PALETA, borderColor: cssVar("--surface", "#fff"), borderWidth: 3 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: {
        legend: leyenda(),
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.label}: ${dinero ? money(ctx.raw) : fmtNum(ctx.raw) + (unidad ? " " + unidad : "")}`,
          },
        },
      },
    },
  });
}

// ============================================================
// PERÍODOS PARA LOS GRÁFICOS DE EVOLUCIÓN
// ============================================================
function inicioSemana(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
const claveSemana = (d) => {
  const s = inicioSemana(d);
  return `${s.getFullYear()}-${s.getMonth()}-${s.getDate()}`;
};
const claveMes = (d) => `${d.getFullYear()}-${d.getMonth()}`;

function ultimasSemanas(n) {
  const base = inicioSemana(new Date());
  const arr = [];
  for (let i = n - 1; i >= 0; i--) {
    const s = new Date(base);
    s.setDate(s.getDate() - i * 7);
    arr.push(s);
  }
  return arr;
}
function ultimosMeses(n) {
  const hoy = new Date();
  const arr = [];
  for (let i = n - 1; i >= 0; i--) arr.push(new Date(hoy.getFullYear(), hoy.getMonth() - i, 1));
  return arr;
}
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const etiquetaSemana = (s) => `${String(s.getDate()).padStart(2, "0")}/${String(s.getMonth() + 1).padStart(2, "0")}`;
const etiquetaMes = (m) => `${MESES_CORTOS[m.getMonth()]} ${String(m.getFullYear()).slice(2)}`;

// Suma `totalFn` de cada item en el bucket que le toca por su fecha.
function porPeriodo(items, fechaFn, totalFn, buckets, claveFn) {
  const map = {};
  buckets.forEach((b) => (map[claveFn(b)] = 0));
  items.forEach((it) => {
    const f = fechaFn(it);
    if (!f) return;
    const k = claveFn(new Date(f));
    if (k in map) map[k] += totalFn(it);
  });
  return buckets.map((b) => Number(map[claveFn(b)].toFixed(2)));
}

const fechaPedido = (p) => p.fechaInicio || p.creado;

// ============================================================
// RENDER
// ============================================================
export function renderStats() {
  const semanas = ultimasSemanas(8);
  const meses = ultimosMeses(6);

  renderGeneral(semanas, meses);
  renderArreglos();
  renderCamisas();
  renderSublimacion();
  renderRedesStats(meses);
  renderPerdidasStats();
}

function llenar(contenedorId, filas) {
  const cont = document.getElementById(contenedorId);
  if (!cont) return;
  cont.innerHTML = "";
  filas.forEach(([label, value]) => cont.appendChild(statCard(label, value)));
}

// ---------- Resumen general ----------
function renderGeneral(semanas, meses) {
  const talleres = [...state.arreglos, ...state.camisas, ...state.sublimacion];
  const facturadoTalleres = talleres.reduce((s, p) => s + totalPedido(p), 0);
  const cobradoTalleres = talleres.reduce((s, p) => s + totalAbonado(p), 0);
  const porCobrarTalleres = talleres.reduce((s, p) => s + Math.max(saldoPendiente(p), 0), 0);

  const facturadoRedesTotal = state.redes.reduce((s, c) => s + facturadoRedes(c), 0);
  const cobradoRedesTotal = state.redes.reduce((s, c) => s + cobradoRedes(c), 0);
  const porCobrarRedes = state.redes.reduce((s, c) => s + deudaRedes(c), 0);

  const perdido = state.perdidas.reduce((s, p) => s + totalPerdida(p), 0);

  llenar("statsGeneral", [
    ["💵 Facturado total", money(facturadoTalleres + facturadoRedesTotal)],
    ["✅ Cobrado total", money(cobradoTalleres + cobradoRedesTotal)],
    ["⚠️ Por cobrar total", money(porCobrarTalleres + porCobrarRedes)],
    ["🔁 Ingreso fijo mensual", money(totalComprometidoRedes())],
    ["💸 Perdido en material", money(perdido)],
  ]);

  const facturadoPorArea = [
    state.arreglos.reduce((s, p) => s + totalPedido(p), 0),
    state.camisas.reduce((s, p) => s + totalPedido(p), 0),
    state.sublimacion.reduce((s, p) => s + totalPedido(p), 0),
    facturadoRedesTotal,
  ];
  dona("chartAreas", ["🎁 Arreglos", "👕 Camisas", "☕ Sublimación", "📱 Redes"], facturadoPorArea.map((n) => Number(n.toFixed(2))), { dinero: true });

  dona(
    "chartDinero",
    ["Cobrado", "Por cobrar"],
    [Number((cobradoTalleres + cobradoRedesTotal).toFixed(2)), Number((porCobrarTalleres + porCobrarRedes).toFixed(2))],
    { dinero: true }
  );

  // La evolución mide los talleres por su fecha de pedido y las mensualidades
  // de redes por el mes al que corresponden.
  const mensualidadesComoItem = state.mensualidades.map((m) => {
    const [a, mes] = m.periodo.split("-").map(Number);
    return { fecha: new Date(a, (mes || 1) - 1, 1).toISOString(), monto: Number(m.monto) || 0 };
  });

  const sumaSemana = porPeriodo(talleres, fechaPedido, totalPedido, semanas, claveSemana);
  barras("chartTotalSemana", semanas.map(etiquetaSemana), sumaSemana, { dinero: true });

  const talleresMes = porPeriodo(talleres, fechaPedido, totalPedido, meses, claveMes);
  const redesMes = porPeriodo(mensualidadesComoItem, (m) => m.fecha, (m) => m.monto, meses, claveMes);
  const totalMes = talleresMes.map((v, i) => Number((v + redesMes[i]).toFixed(2)));
  barras("chartTotalMes", meses.map(etiquetaMes), totalMes, { dinero: true });
}

// ---------- 🎁 Arreglos ----------
function renderArreglos() {
  const lista = state.arreglos;
  const entregados = lista.filter((p) => p.estado === faseFinal("arreglos"));
  const dias = lista.map((p) => diasProduccion(p, "arreglos")).filter((d) => d != null);
  const delivery = lista.filter((p) => p.entregaTipo === "delivery");

  llenar("statsArreglos", [
    ["🎁 Piezas totales", fmtNum(lista.reduce((s, p) => s + totalUnidades(p), 0))],
    ["📋 Pedidos", fmtNum(lista.length)],
    ["✅ Entregados", fmtNum(entregados.length)],
    ["💵 Facturado", money(lista.reduce((s, p) => s + totalPedido(p), 0))],
    ["🛵 Con delivery", `${fmtNum(delivery.length)} · ${money(delivery.reduce((s, p) => s + Number(p.costoDelivery || 0), 0))}`],
    ["⏱️ Días prom. de producción", dias.length ? Math.round(dias.reduce((a, b) => a + b, 0) / dias.length) + " días" : "N/A"],
  ]);

  const porOcasion = {};
  OCASIONES.forEach((o) => (porOcasion[o] = 0));
  lista.forEach((p) => (porOcasion[p.ocasion] = (porOcasion[p.ocasion] || 0) + totalUnidades(p)));
  const ocasionesConDatos = OCASIONES.filter((o) => porOcasion[o] > 0);
  dona(
    "chartOcasion",
    ocasionesConDatos.length ? ocasionesConDatos.map((o) => OCASION_LABEL[o]) : ["Sin datos"],
    ocasionesConDatos.length ? ocasionesConDatos.map((o) => porOcasion[o]) : [0],
    { unidad: "piezas" }
  );

  const porTipo = {};
  TIPOS_ARREGLO.forEach((t) => (porTipo[t] = 0));
  lista.forEach((p) => p.items.forEach((it) => (porTipo[it.tipo] = (porTipo[it.tipo] || 0) + Number(it.cantidad || 0))));
  const tiposConDatos = TIPOS_ARREGLO.filter((t) => porTipo[t] > 0);
  barras(
    "chartTipoArreglo",
    tiposConDatos.length ? tiposConDatos.map((t) => TIPO_ARREGLO_LABEL[t]) : ["Sin datos"],
    tiposConDatos.length ? tiposConDatos.map((t) => porTipo[t]) : [0],
    { horizontal: true, enteros: true }
  );

  graficoPorColumna("chartEstadoArreglos", "arreglos");
}

// ---------- 👕 Camisas ----------
function renderCamisas() {
  const lista = state.camisas;
  const entregadas = lista.filter((p) => p.estado === faseFinal("camisas"));
  const dias = lista.map((p) => diasProduccion(p, "camisas")).filter((d) => d != null);
  const totalCam = lista.reduce((s, p) => s + totalUnidades(p), 0);
  const facturado = lista.reduce((s, p) => s + totalPedido(p), 0);

  llenar("statsCamisas", [
    ["👕 Camisas totales", fmtNum(totalCam)],
    ["📋 Pedidos", fmtNum(lista.length)],
    ["✅ Entregados", fmtNum(entregadas.length)],
    ["💵 Facturado", money(facturado)],
    ["💲 Precio prom. por camisa", money(totalCam > 0 ? facturado / totalCam : 0)],
    ["⏱️ Días prom. de producción", dias.length ? Math.round(dias.reduce((a, b) => a + b, 0) / dias.length) + " días" : "N/A"],
  ]);

  const porGenero = {};
  GENEROS.forEach((g) => (porGenero[g] = 0));
  lista.forEach((p) => p.items.forEach((it) => (porGenero[it.genero] = (porGenero[it.genero] || 0) + Number(it.cantidad || 0))));
  dona("chartGenero", GENEROS, GENEROS.map((g) => porGenero[g] || 0), { unidad: "camisas" });

  const porTalla = {};
  lista.forEach((p) => p.items.forEach((it) => (porTalla[it.talla] = (porTalla[it.talla] || 0) + Number(it.cantidad || 0))));
  const topTallas = Object.entries(porTalla)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  barras(
    "chartTallas",
    topTallas.length ? topTallas.map((t) => t[0]) : ["Sin datos"],
    topTallas.length ? topTallas.map((t) => t[1]) : [0],
    { horizontal: true, enteros: true }
  );

  const porTecnica = {};
  TECNICAS_CAMISA.forEach((t) => (porTecnica[t] = 0));
  lista.forEach((p) => (porTecnica[p.tecnica] = (porTecnica[p.tecnica] || 0) + totalUnidades(p)));
  dona("chartTecnica", TECNICAS_CAMISA.map((t) => TECNICA_CAMISA_LABEL[t]), TECNICAS_CAMISA.map((t) => porTecnica[t]), { unidad: "camisas" });

  graficoPorColumna("chartEstadoCamisas", "camisas");
}

// ---------- ☕ Sublimación ----------
function renderSublimacion() {
  const lista = state.sublimacion;
  const piezas = lista.reduce((s, p) => s + totalUnidades(p), 0);
  const facturado = lista.reduce((s, p) => s + totalPedido(p), 0);

  llenar("statsSublimacion", [
    ["☕ Piezas totales", fmtNum(piezas)],
    ["📋 Pedidos", fmtNum(lista.length)],
    ["✅ Entregados", fmtNum(lista.filter((p) => p.estado === faseFinal("sublimacion")).length)],
    ["💵 Facturado", money(facturado)],
    ["💲 Precio prom. por pieza", money(piezas > 0 ? facturado / piezas : 0)],
    ["⚠️ Por cobrar", money(lista.reduce((s, p) => s + Math.max(saldoPendiente(p), 0), 0))],
  ]);

  const porArticulo = {};
  ARTICULOS_SUBLIMACION.forEach((a) => (porArticulo[a] = 0));
  lista.forEach((p) => p.items.forEach((it) => (porArticulo[it.articulo] = (porArticulo[it.articulo] || 0) + Number(it.cantidad || 0))));
  const conDatos = ARTICULOS_SUBLIMACION.filter((a) => porArticulo[a] > 0);
  barras(
    "chartArticulos",
    conDatos.length ? conDatos.map((a) => ARTICULO_SUBLIMACION_LABEL[a]) : ["Sin datos"],
    conDatos.length ? conDatos.map((a) => porArticulo[a]) : [0],
    { horizontal: true, enteros: true }
  );

  const porCliente = {};
  lista.forEach((p) => {
    const k = (p.cliente.nombre || "Sin cliente").trim() || "Sin cliente";
    porCliente[k] = (porCliente[k] || 0) + totalUnidades(p);
  });
  const top = Object.entries(porCliente)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  barras(
    "chartSubCliente",
    top.length ? top.map((t) => t[0]) : ["Sin datos"],
    top.length ? top.map((t) => t[1]) : [0],
    { horizontal: true, enteros: true, color: PALETA[1] }
  );

  graficoPorColumna("chartEstadoSublimacion", "sublimacion");
}

// Cuántos pedidos hay en cada columna del tablero, con el color de la columna.
function graficoPorColumna(canvasId, cual) {
  const KEYS = { arreglos: ["fasesArreglos", "arreglos"], camisas: ["fasesCamisas", "camisas"], sublimacion: ["fasesSublimacion", "sublimacion"] };
  const [fasesKey, stateKey] = KEYS[cual];
  const fases = state[fasesKey];
  const ids = new Set(fases.map((f) => f.id));
  const primera = fases.length ? fases[0].id : null;
  const cuenta = {};
  fases.forEach((f) => (cuenta[f.id] = 0));
  state[stateKey].forEach((p) => {
    const clave = ids.has(p.estado) ? p.estado : primera;
    if (clave != null) cuenta[clave] += 1;
  });
  pintar(canvasId, {
    type: "bar",
    data: {
      labels: fases.map((f) => f.nombre),
      datasets: [{ label: "pedidos", data: fases.map((f) => cuenta[f.id]), backgroundColor: fases.map((f) => f.color), borderRadius: 6, maxBarThickness: 34 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: ejes({ enteros: true }),
    },
  });
}

// ---------- 📱 Redes ----------
function renderRedesStats(meses) {
  const lista = state.redes;
  const activos = lista.filter((c) => c.estado === "activo");
  const contenido = state.mensualidades.reduce((s, m) => s + totalEntregables(m.entregado), 0);

  llenar("statsRedes", [
    ["🟢 Clientes activos", fmtNum(activos.length)],
    ["📋 Clientes totales", fmtNum(lista.length)],
    ["🔁 Comprometido al mes", money(totalComprometidoRedes())],
    ["💵 Facturado histórico", money(lista.reduce((s, c) => s + facturadoRedes(c), 0))],
    ["⚠️ Por cobrar", money(lista.reduce((s, c) => s + deudaRedes(c), 0))],
    ["📝 Contenido entregado", fmtNum(contenido) + " piezas"],
  ]);

  const porPlan = {};
  PLANES_REDES.forEach((p) => (porPlan[p] = 0));
  lista.forEach((c) => (porPlan[c.plan] = (porPlan[c.plan] || 0) + 1));
  dona("chartPlanes", PLANES_REDES.map((p) => PLAN_REDES_LABEL[p]), PLANES_REDES.map((p) => porPlan[p]), { unidad: "clientes" });

  const porRed = {};
  REDES_DISPONIBLES.forEach((r) => (porRed[r] = 0));
  lista.forEach((c) => (c.redes || []).forEach((r) => (porRed[r] = (porRed[r] || 0) + 1)));
  const redesConDatos = REDES_DISPONIBLES.filter((r) => porRed[r] > 0);
  barras(
    "chartRedesUsadas",
    redesConDatos.length ? redesConDatos.map((r) => RED_LABEL[r]) : ["Sin datos"],
    redesConDatos.length ? redesConDatos.map((r) => porRed[r]) : [0],
    { horizontal: true, enteros: true, color: PALETA[4] }
  );

  // Las mensualidades se ubican en el mes al que corresponden, no en el día en
  // que se registraron.
  const comoItem = (filtro) =>
    state.mensualidades.filter(filtro).map((m) => {
      const [a, mes] = m.periodo.split("-").map(Number);
      return { fecha: new Date(a, (mes || 1) - 1, 1).toISOString(), monto: Number(m.monto) || 0, piezas: totalEntregables(m.entregado) };
    });

  barras(
    "chartRedesMes",
    meses.map(etiquetaMes),
    porPeriodo(comoItem((m) => m.pagado), (m) => m.fecha, (m) => m.monto, meses, claveMes),
    { dinero: true, color: PALETA[2] }
  );
  barras(
    "chartContenidoMes",
    meses.map(etiquetaMes),
    porPeriodo(comoItem(() => true), (m) => m.fecha, (m) => m.piezas, meses, claveMes),
    { enteros: true, color: PALETA[3] }
  );
}

// ---------- 🗑️ Pérdidas ----------
function renderPerdidasStats() {
  const lista = state.perdidas;
  const soloPerdidas = lista.filter((p) => (p.tipo || "perdida") === "perdida");
  const soloPruebas = lista.filter((p) => p.tipo === "prueba");

  llenar("statsPerdidas", [
    ["💸 Total perdido", money(lista.reduce((s, p) => s + totalPerdida(p), 0))],
    ["🗑️ Piezas perdidas", fmtNum(soloPerdidas.reduce((s, p) => s + Number(p.cantidad || 0), 0))],
    ["🧪 Piezas en pruebas", fmtNum(soloPruebas.reduce((s, p) => s + Number(p.cantidad || 0), 0))],
    ["💸 Costo de las pruebas", money(soloPruebas.reduce((s, p) => s + totalPerdida(p), 0))],
  ]);

  const porArea = {};
  AREAS_PERDIDA.forEach((a) => (porArea[a] = 0));
  lista.forEach((p) => (porArea[p.area] = (porArea[p.area] || 0) + totalPerdida(p)));
  const conDatos = AREAS_PERDIDA.filter((a) => porArea[a] > 0);
  dona(
    "chartPerdidasArea",
    conDatos.length ? conDatos.map((a) => AREA_PERDIDA_LABEL[a]) : ["Sin datos"],
    conDatos.length ? conDatos.map((a) => Number(porArea[a].toFixed(2))) : [0],
    { dinero: true }
  );
}

// ============================================================
// TEMA
// Chart.js guarda los colores al crear el gráfico, así que al cambiar de tema
// hay que volver a pintarlos (solo si la pestaña está a la vista).
// ============================================================
function aplicarTemaAChart() {
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.color = cssVar("--text-soft", "#6E6E68");
}
aplicarTemaAChart();

alCambiarTema(() => {
  aplicarTemaAChart();
  const seccion = document.getElementById("section-stats");
  if (seccion && seccion.classList.contains("active")) renderStats();
});
