import { state, AREAS_PERDIDA, AREA_PERDIDA_LABEL } from "../state.js";
import { money, toInputDate, fechaInputToISO, marcarCampo, enfocarPrimerInvalido } from "../utils.js";
import { crearPerdida, actualizarPerdida } from "../api.js";
import { render } from "../render.js";

const el = (id) => document.getElementById(id);
const overlay = el("modalPerdidaOverlay");
const form = el("formPerdida");

el("perdidaArea").innerHTML = AREAS_PERDIDA.map((a) => `<option value="${a}">${AREA_PERDIDA_LABEL[a]}</option>`).join("");

function actualizarResumen() {
  const cantidad = Number(el("perdidaCantidad").value) || 0;
  const costo = Number(el("perdidaCosto").value) || 0;
  el("perdidaResumenTotal").textContent = money(cantidad * costo);
}
form.addEventListener("input", actualizarResumen);

export function abrirNuevaPerdida() {
  form.reset();
  el("perdidaId").value = "";
  el("modalPerdidaTitulo").textContent = "Nueva pérdida / prueba";
  el("perdidaFecha").value = toInputDate();
  el("perdidaTipo").value = "perdida";
  el("perdidaArea").value = "sublimacion";
  el("perdidaCantidad").value = 1;
  el("perdidaCosto").value = "";
  actualizarResumen();
  overlay.classList.add("active");
  el("perdidaCosto").focus();
}

export function abrirEditarPerdida(id) {
  const p = state.perdidas.find((x) => x.id === id);
  if (!p) return;
  form.reset();
  el("perdidaId").value = p.id;
  el("modalPerdidaTitulo").textContent = "Editar pérdida / prueba";
  el("perdidaFecha").value = toInputDate(p.fecha);
  el("perdidaTipo").value = p.tipo || "perdida";
  el("perdidaArea").value = p.area || "sublimacion";
  el("perdidaCantidad").value = p.cantidad;
  el("perdidaCosto").value = p.costoUnitario;
  el("perdidaDescripcion").value = p.descripcion || "";
  actualizarResumen();
  overlay.classList.add("active");
}

function cerrar() {
  overlay.classList.remove("active");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fechaEl = el("perdidaFecha");
  const cantidadEl = el("perdidaCantidad");
  const costoEl = el("perdidaCosto");
  const cantidad = Number(cantidadEl.value);
  const costoUnitario = Number(costoEl.value);

  let valido = marcarCampo(fechaEl, !!fechaEl.value);
  valido = marcarCampo(cantidadEl, cantidad > 0) && valido;
  valido = marcarCampo(costoEl, !isNaN(costoUnitario) && costoUnitario >= 0) && valido;
  if (!valido) {
    enfocarPrimerInvalido(form);
    return;
  }

  const datos = {
    fecha: fechaInputToISO(fechaEl.value),
    tipo: el("perdidaTipo").value,
    area: el("perdidaArea").value,
    descripcion: el("perdidaDescripcion").value.trim(),
    cantidad,
    costoUnitario,
  };

  const id = el("perdidaId").value;
  if (id) await actualizarPerdida(id, datos);
  else await crearPerdida(datos);
  cerrar();
  render();
});

el("btnNuevaPerdida").addEventListener("click", abrirNuevaPerdida);
el("btnCerrarModalPerdida").addEventListener("click", cerrar);
el("btnCancelarModalPerdida").addEventListener("click", cerrar);
