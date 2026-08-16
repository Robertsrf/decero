// 👤 Usuarios: alta, edición, cambio de código y baja de las cuentas del
// equipo. Solo la ven los administradores.
//
// Las comprobaciones de permiso que hay aquí son comodidad, no seguridad: la
// base de datos vuelve a comprobarlo todo y rechaza cualquier operación que no
// corresponda, venga de donde venga.
import { state } from "../state.js";
import { ETIQUETA_ROL, DESCRIPCION_ROL, getUsuarioActual } from "../auth.js";
import { escapeHtml, fechaLegible, statCardHtml, fmtNum } from "../utils.js";
import { eliminarUsuario } from "../api.js";
import { render } from "../render.js";
import { abrirNuevoUsuario, abrirEditarUsuario, abrirCambiarCodigo } from "../modales/usuario.js";

let filtroTexto = "";

const ORDEN_ROL = { superadmin: 0, admin: 1, editor: 2, lectura: 3 };

export function renderUsuarios() {
  const yo = getUsuarioActual();
  const soySuperadmin = yo && yo.rol === "superadmin";

  const activos = state.usuarios.filter((u) => u.activo);
  document.getElementById("usuariosResumen").innerHTML =
    statCardHtml("👥 Cuentas", fmtNum(state.usuarios.length)) +
    statCardHtml("🟢 Activas", fmtNum(activos.length)) +
    statCardHtml("🛡️ Administradores", fmtNum(activos.filter((u) => u.rol === "superadmin" || u.rol === "admin").length)) +
    statCardHtml("⏸️ Desactivadas", fmtNum(state.usuarios.length - activos.length));

  const cont = document.getElementById("usuariosLista");
  const texto = filtroTexto.trim().toLowerCase();
  const visibles = state.usuarios
    .filter((u) => !texto || u.nombre.toLowerCase().includes(texto) || u.email.toLowerCase().includes(texto))
    .sort((a, b) => {
      if (a.activo !== b.activo) return a.activo ? -1 : 1;
      if (ORDEN_ROL[a.rol] !== ORDEN_ROL[b.rol]) return ORDEN_ROL[a.rol] - ORDEN_ROL[b.rol];
      return a.nombre.localeCompare(b.nombre, "es");
    });

  if (!visibles.length) {
    cont.innerHTML = `<div class="empty-state">No hay usuarios que coincidan.</div>`;
    return;
  }

  cont.innerHTML = visibles
    .map((u) => {
      const soyYo = yo && yo.id === u.id;
      // Un administrador normal no puede tocar la cuenta de un Super Admin.
      const bloqueado = u.rol === "superadmin" && !soySuperadmin;
      return `
      <div class="usuario-card neu-raised ${u.activo ? "" : "inactivo"} rol-${u.rol}">
        <div class="card-top">
          <div>
            <div class="usuario-nombre">${escapeHtml(u.nombre)}${soyYo ? ' <span class="badge marca">tú</span>' : ""}</div>
            <div class="usuario-email">${escapeHtml(u.email)}</div>
          </div>
          <span class="badge ${u.activo ? "pagado" : ""}">${u.activo ? "🟢 Activo" : "⏸️ Desactivado"}</span>
        </div>

        <div class="usuario-rol">
          <span class="badge marca">${ETIQUETA_ROL[u.rol] || u.rol}</span>
          <span class="usuario-rol-desc">${DESCRIPCION_ROL[u.rol] || ""}</span>
        </div>

        <div class="card-fecha">Dado de alta el ${fechaLegible(u.creado)}</div>

        <div class="card-actions">
          <button class="neu-btn icon" data-codigo="${u.id}" title="Cambiar código de acceso" ${bloqueado && !soyYo ? "disabled" : ""}>🔑</button>
          <button class="neu-btn icon" data-editar="${u.id}" title="Editar" ${bloqueado ? "disabled" : ""}>✏️</button>
          <button class="neu-btn icon danger" data-eliminar="${u.id}" title="${soyYo ? "No puedes eliminar tu propia cuenta" : "Eliminar"}" ${soyYo || bloqueado ? "disabled" : ""}>🗑️</button>
        </div>
      </div>`;
    })
    .join("");

  cont.querySelectorAll("[data-editar]").forEach((b) =>
    b.addEventListener("click", () => abrirEditarUsuario(b.dataset.editar))
  );
  cont.querySelectorAll("[data-codigo]").forEach((b) =>
    b.addEventListener("click", () => abrirCambiarCodigo(b.dataset.codigo))
  );
  cont.querySelectorAll("[data-eliminar]").forEach((b) =>
    b.addEventListener("click", () => confirmarEliminar(b.dataset.eliminar))
  );
}

async function confirmarEliminar(id) {
  const u = state.usuarios.find((x) => x.id === id);
  if (!u) return;
  if (
    !confirm(
      `¿Eliminar la cuenta de "${u.nombre}" (${u.email})?\n\n` +
        `Perderá el acceso al instante y no se puede deshacer.\n` +
        `Si solo quieres que deje de entrar temporalmente, edítala y desactívala.`
    )
  ) {
    return;
  }
  try {
    await eliminarUsuario(id);
    render();
  } catch (e) {
    alert("No se pudo eliminar la cuenta.\n\n" + e.message);
  }
}

document.getElementById("buscadorUsuarios").addEventListener("input", (e) => {
  filtroTexto = e.target.value;
  renderUsuarios();
});
document.getElementById("btnNuevoUsuario").addEventListener("click", abrirNuevoUsuario);
