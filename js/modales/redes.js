// Formularios de 📱 Redes sociales: el cliente (plan, monto, corte, redes y
// entregables) y la mensualidad de cada mes (cuánto se cobró y qué se entregó).
import {
  state,
  PLANES_REDES,
  PLAN_REDES_LABEL,
  ESTADOS_REDES,
  ESTADO_REDES_LABEL,
  REDES_DISPONIBLES,
  RED_LABEL,
  TIPOS_ENTREGABLE,
  ENTREGABLE_LABEL,
  mensualidadDelPeriodo,
} from "../state.js";
import { money, toInputDate, fechaInputToISO, clavePeriodoMes, periodoLegible, marcarCampo, enfocarPrimerInvalido } from "../utils.js";
import { crearClienteRedes, actualizarClienteRedes, guardarMensualidad } from "../api.js";
import { render } from "../render.js";

const el = (id) => document.getElementById(id);

const overlayCliente = el("modalRedesOverlay");
const formCliente = el("formRedes");
const overlayMens = el("modalMensualidadOverlay");
const formMens = el("formMensualidad");

// ============================================================
// SELECTS Y CASILLAS QUE SE ARMAN UNA SOLA VEZ
// ============================================================
el("redesPlan").innerHTML = PLANES_REDES.map((p) => `<option value="${p}">${PLAN_REDES_LABEL[p]}</option>`).join("");
el("redesEstado").innerHTML = ESTADOS_REDES.map((e) => `<option value="${e}">${ESTADO_REDES_LABEL[e]}</option>`).join("");

el("redesCheckboxes").innerHTML = REDES_DISPONIBLES.map(
  (r) => `<label class="chip-check" data-red="${r}"><input type="checkbox" value="${r}"> ${RED_LABEL[r]}</label>`
).join("");
// La casilla se pinta de amarillo cuando está marcada: se lee de un vistazo
// cuáles redes lleva el cliente sin tener que mirar los cuadraditos.
el("redesCheckboxes").addEventListener("change", (e) => {
  const label = e.target.closest(".chip-check");
  if (label) label.classList.toggle("marcado", e.target.checked);
});

function camposEntregables(contenedorId, prefijo) {
  el(contenedorId).innerHTML = TIPOS_ENTREGABLE.map(
    (k) => `<div>
      <label for="${prefijo}_${k}">${ENTREGABLE_LABEL[k]}</label>
      <input type="number" id="${prefijo}_${k}" min="0" step="1" value="0">
    </div>`
  ).join("");
}
camposEntregables("redesEntregables", "entComp");
camposEntregables("mensualidadEntregado", "entReal");

function leerEntregables(prefijo) {
  const out = {};
  TIPOS_ENTREGABLE.forEach((k) => (out[k] = Number(el(`${prefijo}_${k}`).value) || 0));
  return out;
}
function pintarEntregables(prefijo, valores) {
  TIPOS_ENTREGABLE.forEach((k) => (el(`${prefijo}_${k}`).value = Number((valores || {})[k]) || 0));
}

// ============================================================
// CLIENTE DE REDES
// ============================================================
export function abrirNuevoRedes() {
  formCliente.reset();
  el("redesId").value = "";
  el("modalRedesTitulo").textContent = "Nuevo cliente de redes";
  el("redesPlan").value = "basico";
  el("redesEstado").value = "activo";
  el("redesDiaCorte").value = 1;
  el("redesMonto").value = 0;
  el("redesFechaInicio").value = toInputDate();
  el("redesFechaFin").value = "";
  marcarRedes([]);
  pintarEntregables("entComp", {});
  overlayCliente.classList.add("active");
  el("redesCliente").focus();
}

export function abrirEditarRedes(id) {
  const c = state.redes.find((x) => x.id === id);
  if (!c) return;
  formCliente.reset();
  el("redesId").value = c.id;
  el("modalRedesTitulo").textContent = "Editar cliente de redes";
  el("redesCliente").value = c.cliente;
  el("redesTelefono").value = c.telefono || "";
  el("redesEstado").value = c.estado || "activo";
  el("redesPlan").value = c.plan || "basico";
  el("redesPlanNombre").value = c.planNombre || "";
  el("redesMonto").value = c.montoMensual || 0;
  el("redesDiaCorte").value = c.diaCorte || 1;
  el("redesFechaInicio").value = c.fechaInicio ? toInputDate(c.fechaInicio) : "";
  el("redesFechaFin").value = c.fechaFin ? toInputDate(c.fechaFin) : "";
  el("redesNotas").value = c.notas || "";
  el("redesDescripcion").value = c.descripcion || "";
  marcarRedes(c.redes || []);
  pintarEntregables("entComp", c.entregables);
  overlayCliente.classList.add("active");
}

function marcarRedes(activas) {
  el("redesCheckboxes")
    .querySelectorAll(".chip-check")
    .forEach((label) => {
      const input = label.querySelector("input");
      input.checked = activas.includes(input.value);
      label.classList.toggle("marcado", input.checked);
    });
}

function leerRedesMarcadas() {
  return Array.from(el("redesCheckboxes").querySelectorAll("input:checked")).map((i) => i.value);
}

function cerrarCliente() {
  overlayCliente.classList.remove("active");
}

formCliente.addEventListener("submit", async (e) => {
  e.preventDefault();

  const clienteEl = el("redesCliente");
  const montoEl = el("redesMonto");
  const cliente = clienteEl.value.trim();
  const monto = Number(montoEl.value);

  let valido = marcarCampo(clienteEl, !!cliente);
  valido = marcarCampo(montoEl, !isNaN(monto) && monto >= 0) && valido;
  if (!valido) {
    enfocarPrimerInvalido(formCliente);
    return;
  }

  const datos = {
    cliente,
    telefono: el("redesTelefono").value.trim(),
    notas: el("redesNotas").value.trim(),
    descripcion: el("redesDescripcion").value.trim(),
    plan: el("redesPlan").value,
    planNombre: el("redesPlanNombre").value.trim(),
    montoMensual: monto,
    diaCorte: Math.min(Math.max(Number(el("redesDiaCorte").value) || 1, 1), 28),
    fechaInicio: el("redesFechaInicio").value ? fechaInputToISO(el("redesFechaInicio").value) : null,
    fechaFin: el("redesFechaFin").value ? fechaInputToISO(el("redesFechaFin").value) : null,
    estado: el("redesEstado").value,
    redes: leerRedesMarcadas(),
    entregables: leerEntregables("entComp"),
  };

  const id = el("redesId").value;
  const btn = formCliente.querySelector('button[type="submit"]');
  const original = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Guardando…";
  try {
    if (id) await actualizarClienteRedes(id, datos);
    else await crearClienteRedes(datos);
    cerrarCliente();
    render();
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
});

el("btnCerrarModalRedes").addEventListener("click", cerrarCliente);
el("btnCancelarModalRedes").addEventListener("click", cerrarCliente);

// ============================================================
// MENSUALIDAD
//
// Si se abre sin período, se propone el mes en curso; si ya existe una
// mensualidad de ese mes, se abre para editarla en vez de crear otra (la base
// de datos solo admite una por cliente y mes).
// ============================================================
export function abrirMensualidad(redesId, periodo) {
  const c = state.redes.find((x) => x.id === redesId);
  if (!c) return;
  const clave = periodo || clavePeriodoMes();
  const existente = mensualidadDelPeriodo(redesId, clave);

  formMens.reset();
  el("mensualidadRedesId").value = redesId;
  el("modalMensualidadTitulo").textContent = existente ? "Editar mensualidad" : "Registrar mensualidad";
  el("mensualidadContexto").textContent =
    `${c.cliente} · ${periodoLegible(clave)} · plan de ${money(c.montoMensual)} al mes` +
    (existente ? " · ya registrada, se va a actualizar" : "");
  el("mensualidadPeriodo").value = clave;
  el("mensualidadMonto").value = existente ? existente.monto : c.montoMensual;
  el("mensualidadPagado").value = existente && existente.pagado ? "si" : "no";
  el("mensualidadNotas").value = existente ? existente.notas || "" : "";
  pintarEntregables("entReal", existente ? existente.entregado : {});
  overlayMens.classList.add("active");
}

function cerrarMens() {
  overlayMens.classList.remove("active");
}

// Al cambiar de mes dentro del formulario, se recarga lo que ya hubiera de ese
// mes: si no, se sobrescribiría con lo que estaba en pantalla.
el("mensualidadPeriodo").addEventListener("change", () => {
  const redesId = el("mensualidadRedesId").value;
  const clave = el("mensualidadPeriodo").value;
  if (!redesId || !clave) return;
  abrirMensualidad(redesId, clave);
});

formMens.addEventListener("submit", async (e) => {
  e.preventDefault();
  const redesId = el("mensualidadRedesId").value;
  const periodoEl = el("mensualidadPeriodo");
  const montoEl = el("mensualidadMonto");
  const periodo = periodoEl.value;
  const monto = Number(montoEl.value);

  let valido = marcarCampo(periodoEl, /^\d{4}-\d{2}$/.test(periodo));
  valido = marcarCampo(montoEl, !isNaN(monto) && monto >= 0) && valido;
  if (!valido) {
    enfocarPrimerInvalido(formMens);
    return;
  }

  const pagado = el("mensualidadPagado").value === "si";
  const previa = mensualidadDelPeriodo(redesId, periodo);

  const btn = formMens.querySelector('button[type="submit"]');
  const original = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Guardando…";
  try {
    await guardarMensualidad(redesId, periodo, {
      monto,
      pagado,
      // Si ya estaba cobrada, se respeta la fecha original del cobro.
      fechaPago: pagado ? (previa && previa.pagado ? previa.fechaPago : new Date().toISOString()) : null,
      entregado: leerEntregables("entReal"),
      notas: el("mensualidadNotas").value.trim(),
    });
    cerrarMens();
    render();
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
});

el("btnCerrarModalMensualidad").addEventListener("click", cerrarMens);
el("btnCancelarModalMensualidad").addEventListener("click", cerrarMens);
