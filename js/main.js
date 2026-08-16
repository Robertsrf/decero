// Decero · arranque general.
//
// El tema se carga primero de todo para que no haya un parpadeo de color al
// entrar; después el resto de la aplicación.
import "./tema.js";

import { initAuth } from "./auth.js";
import { cargarTodo } from "./api.js";
import { iniciarSync, detenerSync } from "./sync.js";
import { reiniciarAvisoEtapaFinal } from "./ui/avisoEtapaFinal.js";
import { render } from "./render.js";
import { ajustarAltoTablero } from "./utils.js";
import { renderTablero } from "./ui/tablero.js";
import { renderRedes, setClienteRedesAbierto } from "./ui/redes.js";
import { setClienteSeleccionado, renderClientesGrid } from "./ui/clientes.js";
import { renderPerdidas } from "./ui/perdidas.js";
import { renderStats } from "./ui/stats.js";
import { abrirHistorialMetas } from "./ui/historialMetas.js";
import { renderUsuarios } from "./ui/usuarios.js";
import { actualizarMenuSecciones } from "./ui/navegacion.js";
import { initNotas } from "./ui/notas.js";
import { initListas } from "./ui/listas.js";
import { initChat } from "./ui/chat.js";
import { initLog, renderLog } from "./ui/log.js";

// Módulos que se cablean solos al cargarse (formularios, paneles, botones).
import "./modales/pedidos.js";
import "./modales/redes.js";
import "./modales/usuario.js";
import "./modales/perdida.js";
import "./modales/abono.js";
import "./modales/fases.js";
import "./modales/precios.js";
import "./ui/metas.js";
import "./ui/logros.js";
import "./ui/notificaciones.js";
import "./ui/calendario.js";
import "./ui/calculadora.js";
import "./ui/herramientas.js";
import "./ui/datos.js";
import "./ui/exportarPdf.js";

// ============================================================
// PESTAÑAS
// ============================================================
const AL_ENTRAR = {
  arreglos: () => renderTablero("arreglos"),
  camisas: () => renderTablero("camisas"),
  sublimacion: () => renderTablero("sublimacion"),
  redes: () => {
    setClienteRedesAbierto(null);
    renderRedes();
  },
  clientes: () => {
    setClienteSeleccionado(null);
    renderClientesGrid();
  },
  perdidas: renderPerdidas,
  stats: renderStats,
  metashist: abrirHistorialMetas,
  usuarios: renderUsuarios,
  log: renderLog,
  datos: () => {},
};

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const tab = btn.dataset.tab;
    document.querySelectorAll(".section").forEach((s) => s.classList.remove("active"));
    document.getElementById("section-" + tab).classList.add("active");
    actualizarMenuSecciones();
    if (AL_ENTRAR[tab]) AL_ENTRAR[tab]();
  });
});

// ============================================================
// DETALLES DE USO
// ============================================================
// Al escribir o cambiar en un campo marcado en rojo, se le quita el resaltado.
document.addEventListener("input", (e) => {
  if (e.target && e.target.classList) e.target.classList.remove("campo-invalido");
});
document.addEventListener("change", (e) => {
  if (e.target && e.target.classList) e.target.classList.remove("campo-invalido");
});

// El botón de tema de la pantalla de login hace lo mismo que el de la cabecera.
const btnTemaLogin = document.getElementById("btnTemaLogin");
if (btnTemaLogin) {
  btnTemaLogin.addEventListener("click", () => document.getElementById("btnTema").click());
}

// Si una operación contra la base de datos falla y nadie la atrapa, sin esto no
// pasaría nada visible: el usuario creería que la app "no le hace caso". Se
// avisa, distinguiendo el caso de permisos porque tiene otra solución.
window.addEventListener("unhandledrejection", (e) => {
  const err = e.reason || {};
  const mensaje = err.message || String(err);
  console.error("Decero · error no atrapado:", err);
  if (/row-level security|permission denied|not authorized|violates policy/i.test(mensaje)) {
    alert(
      "Tu cuenta no tiene permiso para hacer ese cambio en la base de datos.\n\n" +
        "Avísale al administrador: hay que revisar los permisos de tu usuario.\n\n" +
        "Detalle técnico: " + mensaje
    );
  } else {
    alert("No se pudo completar la acción.\n\nDetalle: " + mensaje);
  }
});

// Mantener la altura de los tableros al cambiar el tamaño de la ventana.
window.addEventListener("resize", () => {
  ["boardArreglos", "boardCamisas", "boardSublimacion"].forEach((id) =>
    ajustarAltoTablero(document.getElementById(id))
  );
});

// ============================================================
// AUTENTICACIÓN + CARGA INICIAL
// ============================================================
initAuth({
  onLogin: async (rol) => {
    // Se parte de cero: lo que ya estaba entregado no genera avisos.
    reiniciarAvisoEtapaFinal();
    await cargarTodo();
    render();
    initNotas();
    initListas();
    initChat();
    initLog(rol);
    // Tiempo real + repaso periódico + reconexión automática.
    iniciarSync();
  },
  onLogout: () => {
    detenerSync();
    reiniciarAvisoEtapaFinal();
  },
});
