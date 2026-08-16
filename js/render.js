import { state } from "./state.js";
import { escapeHtml } from "./utils.js";
import { renderTablero } from "./ui/tablero.js";
import { renderRedes, abrirDetalleRedes, getClienteRedesAbierto } from "./ui/redes.js";
import { renderClientesGrid, abrirDetalleCliente, getClienteSeleccionado } from "./ui/clientes.js";
import { renderPerdidas } from "./ui/perdidas.js";
import { renderUsuarios } from "./ui/usuarios.js";
import { renderStats } from "./ui/stats.js";
import { renderHistorialMetas } from "./ui/historialMetas.js";
import { refrescarNotificaciones } from "./ui/notificaciones.js";
import { renderMetas } from "./ui/metas.js";
import { revisarEtapaFinal } from "./ui/avisoEtapaFinal.js";

// El desplegable de "cliente" de todos los formularios se llena con los
// nombres que ya existen en cualquiera de las cuatro áreas: así no se escribe
// dos veces el mismo cliente con distinta grafía.
function actualizarListaClientes() {
  const nombres = new Set();
  [state.arreglos, state.camisas, state.sublimacion].forEach((lista) =>
    lista.forEach((p) => {
      if (p.cliente && p.cliente.nombre) nombres.add(p.cliente.nombre.trim());
    })
  );
  state.redes.forEach((c) => {
    if (c.cliente) nombres.add(c.cliente.trim());
  });

  document.getElementById("listaClientes").innerHTML = Array.from(nombres)
    .sort((a, b) => a.localeCompare(b, "es"))
    .map((n) => `<option value="${escapeHtml(n)}"></option>`)
    .join("");
}

function pestanaActiva() {
  const activa = document.querySelector(".tab-btn.active");
  return activa ? activa.dataset.tab : "arreglos";
}

/**
 * Repinta lo que está a la vista. Se llama después de cada cambio propio y de
 * cada cambio que llega de otra persona.
 */
export function render() {
  // Antes de pintar: ¿alguna tarjeta acaba de llegar a la última columna?
  // (venga el cambio de esta pantalla o de otro usuario).
  revisarEtapaFinal();
  actualizarListaClientes();
  refrescarNotificaciones();

  if (document.getElementById("modalMetasOverlay").classList.contains("active")) renderMetas();

  // Los tres tableros se repintan siempre: son baratos y así al cambiar de
  // pestaña ya está todo al día.
  renderTablero("arreglos");
  renderTablero("camisas");
  renderTablero("sublimacion");

  const tab = pestanaActiva();
  if (tab === "stats") renderStats();
  if (tab === "metashist") renderHistorialMetas();
  if (tab === "perdidas") renderPerdidas();
  if (tab === "usuarios") renderUsuarios();
  if (tab === "redes") {
    const abierto = getClienteRedesAbierto();
    if (abierto) abrirDetalleRedes(abierto);
    else renderRedes();
  }
  if (tab === "clientes") {
    const sel = getClienteSeleccionado();
    if (sel) abrirDetalleCliente(sel);
    else renderClientesGrid();
  }
}
