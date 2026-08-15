import { state, saldoPendiente } from "../state.js";
import { money, toInputDate, fechaLegible, fechaInputToISO } from "../utils.js";
import { TABLAS, agregarPago } from "../api.js";
import { render } from "../render.js";

const overlay = document.getElementById("modalAbonoOverlay");
const form = document.getElementById("formAbono");

// 'arreglo' | 'camisa' | 'sublimacion' -> el tablero donde vive ese pedido.
const TABLERO_POR_ENTIDAD = { arreglo: "arreglos", camisa: "camisas", sublimacion: "sublimacion" };
const NOMBRE_AREA = { arreglo: "Arreglo", camisa: "Camisas", sublimacion: "Sublimación" };

export function abrirModalAbono(entidadTipo, id) {
  const cual = TABLERO_POR_ENTIDAD[entidadTipo];
  if (!cual) return;
  const p = state[TABLAS[cual].stateKey].find((x) => x.id === id);
  if (!p) return;

  document.getElementById("abonoContexto").textContent =
    `${p.cliente.nombre} · ${NOMBRE_AREA[entidadTipo]} del ${fechaLegible(p.fechaInicio || p.creado)} · ` +
    `Saldo pendiente: ${money(saldoPendiente(p))}`;
  document.getElementById("abonoTipo").value = entidadTipo;
  document.getElementById("abonoTargetId").value = id;
  document.getElementById("abonoFecha").value = toInputDate();
  document.getElementById("abonoMonto").value = "";
  overlay.classList.add("active");
  document.getElementById("abonoMonto").focus();
}

function cerrar() {
  overlay.classList.remove("active");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const entidadTipo = document.getElementById("abonoTipo").value;
  const id = document.getElementById("abonoTargetId").value;
  const fechaInput = document.getElementById("abonoFecha").value;
  const monto = Number(document.getElementById("abonoMonto").value);

  if (!fechaInput || !monto || monto <= 0) {
    alert("Ingresa una fecha y un monto válido mayor a 0.");
    return;
  }

  await agregarPago(entidadTipo, id, fechaInputToISO(fechaInput), monto);
  cerrar();
  render();
});

document.getElementById("btnCerrarModalAbono").addEventListener("click", cerrar);
document.getElementById("btnCancelarModalAbono").addEventListener("click", cerrar);
// Solo se cierra con la ✕ o Cancelar (no al hacer clic afuera).
