// Columnas configurables de los tres tableros.
//
// El `id` de una columna es lo que se guarda en cada pedido, así que renombrar
// una columna no mueve nada: solo cambia lo que se lee en pantalla.
import { state } from "../state.js";
import { TABLAS, guardarFasesTablero } from "../api.js";
import { render } from "../render.js";
import { escapeHtml } from "../utils.js";

const overlay = document.getElementById("modalFasesOverlay");
const titulo = document.getElementById("modalFasesTitulo");
const lista = document.getElementById("fasesLista");

let cual = "arreglos";
let fasesEdit = [];

function nuevoId() {
  return "col-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function pedidosEnFase(id) {
  return state[TABLAS[cual].stateKey].filter((p) => (p.estado || "") === id).length;
}

export function abrirModalFases(c) {
  if (!TABLAS[c]) return;
  cual = c;
  fasesEdit = state[TABLAS[cual].fasesKey].map((f) => ({ ...f }));
  titulo.textContent = `Columnas · ${TABLAS[cual].nombre}`;
  renderLista();
  overlay.classList.add("active");
}

function cerrar() {
  overlay.classList.remove("active");
}

function renderLista() {
  lista.innerHTML = fasesEdit
    .map(
      (f, i) => `<div class="fase-row" data-i="${i}">
        <input type="color" class="fase-color" value="${f.color}" title="Color">
        <input type="text" class="fase-nombre" value="${escapeHtml(f.nombre)}" placeholder="Nombre de la columna">
        <button type="button" class="neu-btn icon fase-up" title="Subir" ${i === 0 ? "disabled" : ""}>↑</button>
        <button type="button" class="neu-btn icon fase-down" title="Bajar" ${i === fasesEdit.length - 1 ? "disabled" : ""}>↓</button>
        <button type="button" class="neu-btn icon danger fase-del" title="Eliminar">🗑️</button>
      </div>`
    )
    .join("");

  lista.querySelectorAll(".fase-row").forEach((row) => {
    const i = Number(row.dataset.i);
    row.querySelector(".fase-color").addEventListener("input", (e) => (fasesEdit[i].color = e.target.value));
    row.querySelector(".fase-nombre").addEventListener("input", (e) => (fasesEdit[i].nombre = e.target.value));
    row.querySelector(".fase-up").addEventListener("click", () => mover(i, -1));
    row.querySelector(".fase-down").addEventListener("click", () => mover(i, 1));
    row.querySelector(".fase-del").addEventListener("click", () => borrar(i));
  });
}

function mover(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= fasesEdit.length) return;
  [fasesEdit[i], fasesEdit[j]] = [fasesEdit[j], fasesEdit[i]];
  renderLista();
}

function borrar(i) {
  const f = fasesEdit[i];
  const n = pedidosEnFase(f.id);
  if (n > 0) {
    alert(`No puedes borrar "${f.nombre}" porque tiene ${n} pedido(s) dentro. Muévelos a otra columna primero.`);
    return;
  }
  if (fasesEdit.length <= 2) {
    alert("El tablero debe tener al menos 2 columnas.");
    return;
  }
  fasesEdit.splice(i, 1);
  renderLista();
}

document.getElementById("btnAgregarFase").addEventListener("click", () => {
  fasesEdit.push({ id: nuevoId(), nombre: "Nueva columna", color: "#FFEE00" });
  renderLista();
});

document.getElementById("btnGuardarFases").addEventListener("click", async () => {
  const limpias = fasesEdit.map((f) => ({
    id: f.id,
    nombre: (f.nombre || "").trim() || "Columna",
    color: f.color || "#FFEE00",
  }));
  if (limpias.length < 2) {
    alert("El tablero debe tener al menos 2 columnas.");
    return;
  }
  try {
    await guardarFasesTablero(cual, limpias);
    cerrar();
    render();
  } catch (e) {
    alert("No se pudieron guardar las columnas: " + e.message);
  }
});

document.getElementById("btnCerrarModalFases").addEventListener("click", cerrar);
document.getElementById("btnCancelarModalFases").addEventListener("click", cerrar);

document.getElementById("btnFasesArreglos").addEventListener("click", () => abrirModalFases("arreglos"));
document.getElementById("btnFasesCamisas").addEventListener("click", () => abrirModalFases("camisas"));
document.getElementById("btnFasesSublimacion").addEventListener("click", () => abrirModalFases("sublimacion"));
