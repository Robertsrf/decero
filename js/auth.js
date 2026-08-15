import { supabase, CONFIGURADO } from "./supabaseClient.js";

// ============================================================
// CUENTAS Y CÓDIGOS DE ACCESO
//
// Se entra solo con un código de 4 dígitos (sin escribir usuario). Cada código
// está ligado a una cuenta de Supabase con un correo fijo e interno. La
// contraseña real de esa cuenta es: <código> + SUFIJO_PASSWORD
// (el sufijo solo existe para cumplir el mínimo de 6 caracteres que pide
// Supabase; el "secreto" de verdad son los 4 dígitos).
//
// rol:
//   'superadmin' -> todo, incluidos importar respaldo y borrar todo
//   'admin'      -> todo el trabajo diario + metas + log
//   'editor'     -> trabajo diario, sin log ni metas
//   'lectura'    -> solo mira, no puede modificar nada (ni aunque quisiera:
//                   la base de datos se lo impide)
//
// Si cambias un correo o agregas cuentas, actualiza también las listas de
// supabase/schema.sql y vuelve a correrlo.
// ============================================================
export const SUFIJO_PASSWORD = "decero";

const CUENTAS = [
  { email: "admin@decero.app", rol: "superadmin", nombre: "Super Admin" },
  { email: "leandro@decero.app", rol: "admin", nombre: "Leandro" },
];

function cuentaPorEmail(email) {
  return CUENTAS.find((x) => x.email === email) || null;
}

let usuarioSesion = null;
export function getUsuarioActual() {
  return usuarioSesion;
}

const loginOverlay = document.getElementById("loginOverlay");
const appShell = document.getElementById("appShell");
const formLogin = document.getElementById("formLogin");
const loginCodigo = document.getElementById("loginCodigo");
const loginError = document.getElementById("loginError");
const usuarioActual = document.getElementById("usuarioActual");
const btnLogout = document.getElementById("btnLogout");

const ETIQUETA_ROL = {
  superadmin: "Super Admin",
  admin: "Administrador",
  editor: "Editor",
  lectura: "Solo lectura",
};

const CLASES_ROL = ["rol-superadmin", "rol-admin", "rol-editor", "rol-lectura"];

function mostrarError(mensaje) {
  loginError.textContent = mensaje;
  loginError.classList.add("visible");
}
function ocultarError() {
  loginError.textContent = "";
  loginError.classList.remove("visible");
}

function mostrarLogin() {
  loginOverlay.classList.remove("hidden");
  appShell.classList.add("hidden");
  loginCodigo.value = "";
}

function aplicarRol(rol) {
  document.body.classList.remove(...CLASES_ROL);
  document.body.classList.add("rol-" + rol);
  // Se muestra el nombre además del permiso: así se ve de una con qué cuenta se
  // entró (útil cuando alguien cree estar en su usuario y está en otro).
  const nombre = usuarioSesion ? usuarioSesion.nombre : "";
  const etiqueta = ETIQUETA_ROL[rol] || "";
  usuarioActual.textContent = nombre ? `${nombre} · ${etiqueta}` : etiqueta;
}

function mostrarApp(rol) {
  loginOverlay.classList.add("hidden");
  appShell.classList.remove("hidden");
  aplicarRol(rol);
}

/**
 * Arranca el flujo de autenticación por código.
 * onLogin(rol) se llama una vez por sesión iniciada; onLogout() al salir.
 */
export function initAuth({ onLogin, onLogout }) {
  formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    ocultarError();

    if (!CONFIGURADO) {
      mostrarError("Falta configurar la conexión a Supabase en js/config.js.");
      return;
    }

    const codigo = loginCodigo.value.trim();
    if (!/^\d{4}$/.test(codigo)) {
      mostrarError("Ingresa tu código de 4 dígitos.");
      return;
    }

    const password = codigo + SUFIJO_PASSWORD;
    const btn = formLogin.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = "Entrando…";

    // El código no dice a qué cuenta pertenece: se prueba contra cada una hasta
    // que alguna acepte la contraseña.
    let ok = false;
    for (const cuenta of CUENTAS) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: cuenta.email, password });
      if (!error && data && data.session) {
        ok = true;
        break;
      }
    }

    btn.disabled = false;
    btn.textContent = "Entrar";
    if (!ok) {
      mostrarError("Código incorrecto.");
      loginCodigo.value = "";
      loginCodigo.focus();
    }
    // Si fue correcto, onAuthStateChange se encarga de mostrar la app.
  });

  btnLogout.addEventListener("click", async () => {
    await supabase.auth.signOut();
  });

  if (!CONFIGURADO) {
    mostrarError("Falta configurar la conexión a Supabase en js/config.js (SUPABASE_URL y SUPABASE_ANON_KEY).");
    return;
  }

  let sesionActivaId = null;

  supabase.auth.onAuthStateChange((_event, session) => {
    if (session && session.user) {
      const cuenta = cuentaPorEmail(session.user.email);
      const rol = cuenta ? cuenta.rol : "editor";
      usuarioSesion = {
        email: session.user.email,
        rol,
        nombre: cuenta ? cuenta.nombre : session.user.email,
      };
      if (sesionActivaId !== session.user.id) {
        sesionActivaId = session.user.id;
        mostrarApp(rol);
        onLogin(rol);
      } else {
        mostrarApp(rol);
      }
    } else {
      sesionActivaId = null;
      usuarioSesion = null;
      document.body.classList.remove(...CLASES_ROL);
      mostrarLogin();
      onLogout();
    }
  });
}
