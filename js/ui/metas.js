import { state, CLAVES_META } from "../state.js";
import { calcularProgreso, metricasConMeta, guardarPeriodosCerrados, METRICAS } from "../metasCalc.js";
import { guardarMetas } from "../api.js";
import { fmtNum, money } from "../utils.js";

const overlay = document.getElementById("modalMetasOverlay");
const contenido = document.getElementById("metasContenido");
const overlayEditar = document.getElementById("modalEditarMetasOverlay");
const camposEditar = document.getElementById("editarMetasCampos");

function cifra(item, valor) {
  return item.dinero ? money(valor) : fmtNum(valor);
}

function barra(item) {
  const pct = item.meta > 0 ? Math.min(100, (item.actual / item.meta) * 100) : 0;
  const cumplida = item.meta > 0 && item.actual >= item.meta;
  return `<div class="meta-item ${cumplida ? "cumplida" : ""}">
    <div class="meta-top">
      <span class="meta-label">${item.label}</span>
      <span class="meta-cifra">${cifra(item, item.actual)} / ${cifra(item, item.meta)}${item.dinero ? "" : " " + item.unidad}${cumplida ? " ✅" : ""}</span>
    </div>
    <div class="meta-barra"><div class="meta-relleno" style="width:${pct}%"></div></div>
  </div>`;
}

function bloque(titulo, periodo, totales) {
  const items = metricasConMeta(state.metas, periodo, totales);
  if (!items.length) return "";
  return `<div class="metas-bloque"><h4>${titulo}</h4>${items.map(barra).join("")}</div>`;
}

export function renderMetas() {
  const p = calcularProgreso();
  const html = bloque("📅 Esta semana", "semana", p.semana) + bloque("🗓️ Este mes", "mes", p.mes);
  contenido.innerHTML =
    html ||
    `<div class="empty-state">Todavía no hay metas configuradas.<br>Las cuentas con acceso completo pueden ponerlas con "✏️ Editar metas".</div>`;
}

// ============================================================
// EDITAR METAS
// ============================================================
function renderCamposEditar() {
  const m = state.metas;
  let html = `<div class="meta-edit-row meta-edit-head"><span></span><span>Semana</span><span>Mes</span></div>`;
  METRICAS.forEach((met) => {
    const paso = met.dinero ? "0.01" : "1";
    const valores = m[met.clave] || { semana: 0, mes: 0 };
    html += `<div class="meta-edit-row">
      <span>${met.label}${met.dinero ? " ($)" : ""}</span>
      ${
        met.soloMes
          ? `<span class="meta-edit-nota">solo por mes</span>`
          : `<input type="number" min="0" step="${paso}" data-meta="${met.clave}" data-per="semana" value="${valores.semana || 0}">`
      }
      <input type="number" min="0" step="${paso}" data-meta="${met.clave}" data-per="mes" value="${valores.mes || 0}">
    </div>`;
  });
  camposEditar.innerHTML = html;
}

function abrirEditar() {
  renderCamposEditar();
  overlayEditar.classList.add("active");
}
function cerrarEditar() {
  overlayEditar.classList.remove("active");
}

async function guardar() {
  const nuevas = {};
  CLAVES_META.forEach((k) => (nuevas[k] = { semana: 0, mes: 0 }));
  camposEditar.querySelectorAll("input[data-meta]").forEach((inp) => {
    nuevas[inp.dataset.meta][inp.dataset.per] = Number(inp.value) || 0;
  });
  try {
    await guardarMetas(nuevas);
    cerrarEditar();
    renderMetas();
  } catch (e) {
    alert("No se pudieron guardar las metas: " + e.message);
  }
}

function cerrarPanel() {
  overlay.classList.remove("active");
}

document.getElementById("btnMetas").addEventListener("click", () => {
  renderMetas();
  overlay.classList.add("active");
  // Al abrir se congelan los períodos cerrados que faltaran, para que el
  // historial no se reescriba al cambiar las metas de hoy.
  guardarPeriodosCerrados();
});
document.getElementById("btnCerrarMetas").addEventListener("click", cerrarPanel);
overlay.addEventListener("click", (e) => {
  if (e.target === overlay) cerrarPanel();
});
document.getElementById("btnVerHistorialMetas").addEventListener("click", () => {
  cerrarPanel();
  document.querySelector('.tab-btn[data-tab="metashist"]').click();
});
document.getElementById("btnEditarMetas").addEventListener("click", abrirEditar);
document.getElementById("btnCerrarEditarMetas").addEventListener("click", cerrarEditar);
document.getElementById("btnCancelarEditarMetas").addEventListener("click", cerrarEditar);
document.getElementById("btnGuardarMetas").addEventListener("click", guardar);
