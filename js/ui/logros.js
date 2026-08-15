// 🏆 Logros del año. Es un tablero de motivación, no un informe: cuenta lo que
// se ha hecho en el año en curso y se reinicia solo el 1 de enero.
import {
  state,
  faseFinal,
  totalUnidades,
  totalPedido,
  totalAbonado,
  facturadoRedes,
  cobradoRedes,
  totalEntregables,
} from "../state.js";
import { money, fmtNum } from "../utils.js";

const overlay = document.getElementById("modalLogrosOverlay");
const grid = document.getElementById("logrosGrid");
const resumen = document.getElementById("logrosResumen");

const CATEGORIAS = [
  { key: "arreglosEnt", icono: "🎁", desc: "piezas de arreglos entregadas", metas: [1, 5, 10, 25, 50, 100, 200, 350, 500, 750, 1000] },
  { key: "pedArreglos", icono: "📋", desc: "pedidos de arreglos entregados", metas: [1, 5, 10, 25, 50, 100, 150, 250] },
  { key: "camisasEnt", icono: "👕", desc: "camisas entregadas", metas: [1, 5, 10, 25, 50, 100, 200, 350, 500, 1000, 1500] },
  { key: "piezasSub", icono: "☕", desc: "piezas sublimadas entregadas", metas: [1, 5, 10, 25, 50, 100, 200, 350, 500, 1000] },
  { key: "contenido", icono: "📝", desc: "piezas de contenido publicadas", metas: [10, 25, 50, 100, 200, 400, 700, 1000, 1500] },
  { key: "mesesRedes", icono: "📱", desc: "mensualidades de redes cobradas", metas: [1, 3, 6, 12, 24, 36, 60, 100] },
  { key: "clientes", icono: "🤝", desc: "clientes atendidos", metas: [1, 3, 5, 10, 15, 25, 40, 60, 100] },
  { key: "facturado", icono: "💵", desc: "facturados", dinero: true, metas: [100, 250, 500, 1000, 2500, 5000, 10000, 20000, 35000, 50000] },
  { key: "cobrado", icono: "💰", desc: "cobrados", dinero: true, metas: [100, 500, 1000, 2500, 5000, 10000, 20000, 35000] },
];

function metricasAnio() {
  const anio = new Date().getFullYear();
  const enAnio = (iso) => iso && new Date(iso).getFullYear() === anio;
  const met = {
    arreglosEnt: 0,
    pedArreglos: 0,
    camisasEnt: 0,
    piezasSub: 0,
    contenido: 0,
    mesesRedes: 0,
    facturado: 0,
    cobrado: 0,
  };
  const clientes = new Set();

  const contarTaller = (cual, lista, claveUnidades, clavePedidos) => {
    const final = faseFinal(cual);
    lista.forEach((p) => {
      const fecha = p.fechaInicio || p.creado;
      if (enAnio(fecha)) {
        met.facturado += totalPedido(p);
        met.cobrado += totalAbonado(p);
        if (p.cliente.nombre) clientes.add(p.cliente.nombre.trim().toLowerCase());
      }
      if (p.estado === final && enAnio(p.fechaEstado)) {
        met[claveUnidades] += totalUnidades(p);
        if (clavePedidos) met[clavePedidos] += 1;
      }
    });
  };
  contarTaller("arreglos", state.arreglos, "arreglosEnt", "pedArreglos");
  contarTaller("camisas", state.camisas, "camisasEnt");
  contarTaller("sublimacion", state.sublimacion, "piezasSub");

  state.redes.forEach((c) => {
    if (enAnio(c.fechaInicio || c.creado) && c.cliente) clientes.add(c.cliente.trim().toLowerCase());
    met.facturado += facturadoRedes(c);
    met.cobrado += cobradoRedes(c);
  });

  state.mensualidades.forEach((m) => {
    const [a] = String(m.periodo || "").split("-").map(Number);
    if (a !== anio) return;
    met.contenido += totalEntregables(m.entregado);
    if (m.pagado) met.mesesRedes += 1;
  });

  met.clientes = clientes.size;
  return met;
}

export function renderLogros() {
  const met = metricasAnio();
  const anio = new Date().getFullYear();
  const logros = [];

  CATEGORIAS.forEach((cat) => {
    const actual = met[cat.key] || 0;
    cat.metas.forEach((meta) => {
      logros.push({
        icono: cat.icono,
        nombre: `${cat.dinero ? money(meta) : meta} ${cat.desc}`,
        desbloqueado: actual >= meta,
        pct: Math.min(100, meta > 0 ? (actual / meta) * 100 : 0),
        actual,
        meta,
        dinero: !!cat.dinero,
      });
    });
  });

  const cumplidos = logros.filter((l) => l.desbloqueado).length;
  resumen.innerHTML = `<div class="logros-resumen">🏆 ${cumplidos} / ${logros.length} logros · Año ${anio}</div>
    <p class="abono-contexto" style="text-align:center">Se cuentan los del año en curso; el 1 de enero se reinician.</p>`;

  grid.innerHTML = logros
    .map(
      (l) => `<div class="logro ${l.desbloqueado ? "desbloqueado" : ""}">
        <div class="ic">${l.desbloqueado ? l.icono : "🔒"}</div>
        <div class="nom">${l.nombre}</div>
        <div class="prog">${l.dinero ? money(l.actual) : fmtNum(l.actual)} / ${l.dinero ? money(l.meta) : fmtNum(l.meta)}</div>
        <div class="mini-barra"><div class="mini-relleno" style="width:${l.pct}%"></div></div>
      </div>`
    )
    .join("");
}

document.getElementById("btnLogros").addEventListener("click", () => {
  renderLogros();
  overlay.classList.add("active");
});
document.getElementById("btnCerrarLogros").addEventListener("click", () => overlay.classList.remove("active"));
overlay.addEventListener("click", (e) => {
  if (e.target === overlay) overlay.classList.remove("active");
});
