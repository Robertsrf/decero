// 🗑️ Pérdidas y pruebas: la taza que se rompió al prensar, la camisa que salió
// mal, la prueba de color. Se mide en piezas y en lo que costó el material.
import { state, totalPerdida, TIPO_PERDIDA_LABEL, AREA_PERDIDA_LABEL } from "../state.js";
import { money, fmtNum, escapeHtml, fechaLegible, statCardHtml } from "../utils.js";
import { eliminarPerdida } from "../api.js";
import { render } from "../render.js";
import { abrirEditarPerdida } from "../modales/perdida.js";

let filtroTexto = "";

export function renderPerdidas() {
  const resumen = document.getElementById("perdidasResumen");
  const soloPerdidas = state.perdidas.filter((p) => (p.tipo || "perdida") === "perdida");
  const soloPruebas = state.perdidas.filter((p) => p.tipo === "prueba");

  resumen.innerHTML =
    statCardHtml("💸 Total perdido", money(state.perdidas.reduce((s, p) => s + totalPerdida(p), 0))) +
    statCardHtml("🗑️ Piezas perdidas", fmtNum(soloPerdidas.reduce((s, p) => s + Number(p.cantidad || 0), 0))) +
    statCardHtml("🧪 Piezas en pruebas", fmtNum(soloPruebas.reduce((s, p) => s + Number(p.cantidad || 0), 0))) +
    statCardHtml("📋 Registros", fmtNum(state.perdidas.length));

  const el = document.getElementById("perdidasList");
  const texto = filtroTexto.trim().toLowerCase();
  const visibles = state.perdidas.filter(
    (p) => !texto || (p.descripcion || "").toLowerCase().includes(texto) || (AREA_PERDIDA_LABEL[p.area] || "").toLowerCase().includes(texto)
  );

  if (!visibles.length) {
    el.innerHTML = `<div class="empty-state">No hay pérdidas ni pruebas registradas.<br>Es buena señal. 🎉</div>`;
    return;
  }

  el.innerHTML = visibles
    .map(
      (p) => `
    <div class="card" style="border-left-color: var(--bad)">
      <div class="card-top">
        <div>
          <div class="card-cliente">${AREA_PERDIDA_LABEL[p.area] || p.area}</div>
          <div class="card-tel">${fechaLegible(p.fecha)}</div>
        </div>
        <span class="badge ${p.tipo === "prueba" ? "info" : "debe"}">${TIPO_PERDIDA_LABEL[p.tipo] || p.tipo}</span>
      </div>
      <div class="card-dato">
        <span class="card-dato-ico">📦</span>
        <span class="card-dato-valor">${fmtNum(p.cantidad)}</span>
        <span class="card-dato-unidad">${Number(p.cantidad) === 1 ? "pieza" : "piezas"}</span>
        <span class="card-dato-detalle">${money(p.costoUnitario)} c/u</span>
      </div>
      ${p.descripcion ? `<div class="card-desc">${escapeHtml(p.descripcion)}</div>` : ""}
      <div class="card-mid"><span>💸 Perdido: <b>${money(totalPerdida(p))}</b></span></div>
      <div class="card-actions">
        <button class="neu-btn icon" data-editar="${p.id}" title="Editar">✏️</button>
        <button class="neu-btn icon danger" data-eliminar="${p.id}" title="Eliminar">🗑️</button>
      </div>
    </div>`
    )
    .join("");

  el.querySelectorAll("[data-editar]").forEach((b) =>
    b.addEventListener("click", () => abrirEditarPerdida(b.dataset.editar))
  );
  el.querySelectorAll("[data-eliminar]").forEach((b) =>
    b.addEventListener("click", () => confirmarEliminar(b.dataset.eliminar))
  );
}

async function confirmarEliminar(id) {
  const p = state.perdidas.find((x) => x.id === id);
  if (!p) return;
  if (!confirm(`¿Eliminar este registro del ${fechaLegible(p.fecha)}? Esta acción no se puede deshacer.`)) return;
  await eliminarPerdida(id);
  render();
}

document.getElementById("buscadorPerdidas").addEventListener("input", (e) => {
  filtroTexto = e.target.value;
  renderPerdidas();
});
