// 💲 Tarifario de referencia. Contenido totalmente libre: cada sección tiene
// las filas que quieran, con un precio "público" y uno de "aliado" (diseñador,
// revendedor, cliente frecuente...).
import { state } from "../state.js";
import { escapeHtml } from "../utils.js";
import { guardarPrecios } from "../api.js";

const overlay = document.getElementById("modalPreciosOverlay");

function crearFila(fila) {
  const row = document.createElement("div");
  row.className = "precios-fila";
  row.innerHTML = `
    <input type="text" class="precios-etiqueta-input" value="${escapeHtml(fila.etiqueta || "")}" placeholder="Ej. Arreglo mediano">
    <input type="number" min="0" step="0.01" class="precio-publico-input" value="${fila.publico || ""}" placeholder="0.00">
    <input type="number" min="0" step="0.01" class="precio-aliado-input" value="${fila.aliado || fila.disenador || ""}" placeholder="0.00">
    <button type="button" class="neu-btn icon danger btn-quitar-fila" title="Quitar precio">🗑️</button>
  `;
  row.querySelector(".btn-quitar-fila").addEventListener("click", () => row.remove());
  return row;
}

function crearSeccion(seccion) {
  const bloque = document.createElement("div");
  bloque.className = "precios-seccion neu-inset";
  bloque.innerHTML = `
    <div class="precios-seccion-header">
      <input type="text" class="precios-seccion-titulo" value="${escapeHtml(seccion.titulo || "")}" placeholder="Nombre de la sección (ej. Sublimación)">
      <button type="button" class="neu-btn icon danger btn-quitar-seccion" title="Eliminar sección">🗑️</button>
    </div>
    <div class="precios-fila precios-header">
      <span>Concepto</span><span>Público ($)</span><span>Aliado ($)</span><span></span>
    </div>
    <div class="precios-filas-lista"></div>
    <button type="button" class="neu-btn small btn-agregar-fila">+ Agregar precio</button>
  `;
  const lista = bloque.querySelector(".precios-filas-lista");
  (seccion.filas || []).forEach((fila) => lista.appendChild(crearFila(fila)));
  bloque.querySelector(".btn-agregar-fila").addEventListener("click", () => {
    lista.appendChild(crearFila({ etiqueta: "", publico: 0, aliado: 0 }));
  });
  bloque.querySelector(".btn-quitar-seccion").addEventListener("click", () => {
    if (document.querySelectorAll("#preciosSecciones .precios-seccion").length <= 1) {
      alert("Debe quedar al menos una sección de precios.");
      return;
    }
    if (confirm("¿Eliminar esta sección del tarifario y todos sus valores?")) bloque.remove();
  });
  return bloque;
}

function abrir() {
  const cont = document.getElementById("preciosSecciones");
  cont.innerHTML = "";
  state.precios.secciones.forEach((sec) => cont.appendChild(crearSeccion(sec)));
  overlay.classList.add("active");
}

function cerrar() {
  overlay.classList.remove("active");
}

document.getElementById("btnAgregarSeccion").addEventListener("click", () => {
  document
    .getElementById("preciosSecciones")
    .appendChild(crearSeccion({ titulo: "", filas: [{ etiqueta: "", publico: 0, aliado: 0 }] }));
});

document.getElementById("formPrecios").addEventListener("submit", async (e) => {
  e.preventDefault();
  const secciones = [];
  document.querySelectorAll("#preciosSecciones .precios-seccion").forEach((bloque) => {
    const titulo = bloque.querySelector(".precios-seccion-titulo").value.trim();
    const filas = [];
    bloque.querySelectorAll(".precios-filas-lista .precios-fila").forEach((row) => {
      const etiqueta = row.querySelector(".precios-etiqueta-input").value.trim();
      const publico = Number(row.querySelector(".precio-publico-input").value) || 0;
      const aliado = Number(row.querySelector(".precio-aliado-input").value) || 0;
      // Una fila totalmente vacía no se guarda: sería ruido en el tarifario.
      if (etiqueta || publico || aliado) filas.push({ etiqueta, publico, aliado });
    });
    secciones.push({ titulo: titulo || "Sin título", filas });
  });
  await guardarPrecios({ secciones: secciones.length ? secciones : [{ titulo: "Precios", filas: [] }] });
  cerrar();
});

document.getElementById("btnPrecios").addEventListener("click", abrir);
document.getElementById("btnCerrarModalPrecios").addEventListener("click", cerrar);
document.getElementById("btnCancelarModalPrecios").addEventListener("click", cerrar);
