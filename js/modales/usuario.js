// Formularios de 👤 Usuarios: alta/edición de una cuenta y cambio de código.
import { state } from "../state.js";
import { ROLES, ETIQUETA_ROL, DESCRIPCION_ROL, getUsuarioActual } from "../auth.js";
import { escapeHtml, marcarCampo, enfocarPrimerInvalido } from "../utils.js";
import { crearUsuario, actualizarUsuario, cambiarCodigoUsuario } from "../api.js";
import { render } from "../render.js";

const el = (id) => document.getElementById(id);

const overlay = el("modalUsuarioOverlay");
const form = el("formUsuario");
const overlayCodigo = el("modalCodigoOverlay");
const formCodigo = el("formCodigo");

// El correo es interno: nadie recibe nada en él, solo identifica la cuenta.
const DOMINIO = "@decero.app";

function opcionesRol() {
  const yo = getUsuarioActual();
  const soySuperadmin = yo && yo.rol === "superadmin";
  return ROLES
    // Solo un Super Admin puede nombrar a otro Super Admin.
    .filter((r) => r !== "superadmin" || soySuperadmin)
    .map((r) => `<option value="${r}">${ETIQUETA_ROL[r]}</option>`)
    .join("");
}

function pintarDescripcionRol() {
  el("usuarioRolDesc").textContent = DESCRIPCION_ROL[el("usuarioRol").value] || "";
}

// Sugiere un correo interno a partir del nombre, para no tener que inventarlo.
function sugerirCorreo() {
  if (el("usuarioId").value) return; // al editar, el correo no se toca
  const base = el("usuarioNombre")
    .value.trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 20);
  el("usuarioEmail").value = base ? base + DOMINIO : "";
}

export function abrirNuevoUsuario() {
  form.reset();
  el("usuarioId").value = "";
  el("modalUsuarioTitulo").textContent = "Nuevo usuario";
  el("usuarioRol").innerHTML = opcionesRol();
  el("usuarioRol").value = "editor";
  el("usuarioActivo").value = "si";
  el("usuarioEmailWrap").style.display = "";
  el("usuarioCodigoWrap").style.display = "";
  el("usuarioActivoWrap").style.display = "none";
  pintarDescripcionRol();
  overlay.classList.add("active");
  el("usuarioNombre").focus();
}

export function abrirEditarUsuario(id) {
  const u = state.usuarios.find((x) => x.id === id);
  if (!u) return;
  form.reset();
  el("usuarioId").value = u.id;
  el("modalUsuarioTitulo").textContent = "Editar usuario";
  el("usuarioRol").innerHTML = opcionesRol();
  // Si edita un rol que no puede asignar (Super Admin), se muestra igual.
  if (!Array.from(el("usuarioRol").options).some((o) => o.value === u.rol)) {
    el("usuarioRol").insertAdjacentHTML("beforeend", `<option value="${u.rol}">${ETIQUETA_ROL[u.rol]}</option>`);
  }
  el("usuarioNombre").value = u.nombre;
  el("usuarioEmail").value = u.email;
  el("usuarioRol").value = u.rol;
  el("usuarioActivo").value = u.activo ? "si" : "no";
  // Al editar no se cambia ni el correo ni el código (el código tiene su propia ventana).
  el("usuarioEmailWrap").style.display = "none";
  el("usuarioCodigoWrap").style.display = "none";
  el("usuarioActivoWrap").style.display = "";
  pintarDescripcionRol();
  overlay.classList.add("active");
  el("usuarioNombre").focus();
}

function cerrar() {
  overlay.classList.remove("active");
}

el("usuarioRol").addEventListener("change", pintarDescripcionRol);
el("usuarioNombre").addEventListener("input", sugerirCorreo);
el("btnCerrarModalUsuario").addEventListener("click", cerrar);
el("btnCancelarModalUsuario").addEventListener("click", cerrar);

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = el("usuarioId").value;
  const nombreEl = el("usuarioNombre");
  const nombre = nombreEl.value.trim();
  let valido = marcarCampo(nombreEl, !!nombre);

  let email = "";
  let codigo = "";
  if (!id) {
    const emailEl = el("usuarioEmail");
    const codigoEl = el("usuarioCodigo");
    email = emailEl.value.trim().toLowerCase();
    codigo = codigoEl.value.trim();
    valido = marcarCampo(emailEl, /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) && valido;
    valido = marcarCampo(codigoEl, /^\d{4}$/.test(codigo)) && valido;
  }
  if (!valido) {
    enfocarPrimerInvalido(form);
    return;
  }

  const rol = el("usuarioRol").value;
  const activo = el("usuarioActivo").value === "si";
  const btn = form.querySelector('button[type="submit"]');
  const original = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Guardando…";
  try {
    if (id) {
      await actualizarUsuario(id, { nombre, rol, activo });
    } else {
      await crearUsuario({ email, codigo, nombre, rol });
      alert(
        `Cuenta creada.\n\n` +
          `${nombre} entra con el código ${codigo}.\n\n` +
          `Anótalo: el código no se puede consultar después, solo cambiar.`
      );
    }
    cerrar();
    render();
  } catch (err) {
    alert("No se pudo guardar.\n\n" + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
});

// ============================================================
// CAMBIAR EL CÓDIGO DE ACCESO
// ============================================================
export function abrirCambiarCodigo(id) {
  const u = state.usuarios.find((x) => x.id === id);
  if (!u) return;
  formCodigo.reset();
  el("codigoUsuarioId").value = u.id;
  el("codigoContexto").innerHTML =
    `Nuevo código de 4 dígitos para <b>${escapeHtml(u.nombre)}</b>. ` +
    `Empezará a funcionar al instante y el anterior dejará de servir.`;
  overlayCodigo.classList.add("active");
  el("codigoNuevo").focus();
}

function cerrarCodigo() {
  overlayCodigo.classList.remove("active");
}

el("btnCerrarModalCodigo").addEventListener("click", cerrarCodigo);
el("btnCancelarModalCodigo").addEventListener("click", cerrarCodigo);

formCodigo.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = el("codigoUsuarioId").value;
  const campo = el("codigoNuevo");
  const codigo = campo.value.trim();
  if (!marcarCampo(campo, /^\d{4}$/.test(codigo))) {
    campo.focus();
    return;
  }
  const u = state.usuarios.find((x) => x.id === id);
  const yo = getUsuarioActual();

  const btn = formCodigo.querySelector('button[type="submit"]');
  const original = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Guardando…";
  try {
    await cambiarCodigoUsuario(id, codigo);
    cerrarCodigo();
    if (yo && yo.id === id) {
      alert(`Tu código ahora es ${codigo}.\n\nLo usarás la próxima vez que entres.`);
    } else {
      alert(`${u ? u.nombre : "El usuario"} entra ahora con el código ${codigo}.`);
    }
  } catch (err) {
    alert("No se pudo cambiar el código.\n\n" + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
});
