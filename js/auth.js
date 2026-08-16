import { supabase, CONFIGURADO } from "./supabaseClient.js";

// ============================================================
// ACCESO POR CÓDIGO DE 4 DÍGITOS
//
// Se entra solo con el código, sin escribir usuario. Cada código es, por
// detrás, la contraseña de una cuenta de Supabase con un correo interno fijo:
// contraseña real = código + SUFIJO_PASSWORD. El sufijo existe solo para
// cumplir el mínimo de 6 caracteres que exige Supabase; el secreto de verdad
// son los 4 dígitos.
//
// Las cuentas YA NO están escritas aquí: viven en la tabla `usuarios` y se
// administran desde 👤 Usuarios. Esta pantalla solo pide la lista de correos
// activos para saber contra cuáles probar el código.
//
// Roles:
//   'superadmin' -> todo, incluidos importar respaldo y borrar todo
//   'admin'      -> todo el trabajo diario + metas + log + gestionar usuarios
//   'editor'     -> trabajo diario, sin log ni metas
//   'lectura'    -> solo mira; la base de datos le rechaza cualquier escritura
// ============================================================
export const SUFIJO_PASSWORD = "decero";

export const ROLES = ["superadmin", "admin", "editor", "lectura"];
export const ETIQUETA_ROL = {
  superadmin: "Super Admin",
  admin: "Administrador",
  editor: "Editor",
  lectura: "Solo lectura",
};
export const DESCRIPCION_ROL = {
  superadmin: "Todo, incluido importar respaldos y borrar todos los datos.",
  admin: "Todo el trabajo diario, metas, log y gestión de usuarios.",
  editor: "Trabajo diario. No ve el log ni fija metas.",
  lectura: "Solo puede mirar. No puede modificar nada.",
};

const CLASES_ROL = ROLES.map((r) => "rol-" + r);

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
  // Se muestra el nombre además del permiso: así se ve de una con qué cuenta
  // se entró (útil cuando alguien cree estar en su usuario y está en otro).
  const nombre = usuarioSesion ? usuarioSesion.nombre : "";
  const etiqueta = ETIQUETA_ROL[rol] || "";
  usuarioActual.textContent = nombre ? `${nombre} · ${etiqueta}` : etiqueta;
}

function mostrarApp(rol) {
  loginOverlay.classList.add("hidden");
  appShell.classList.remove("hidden");
  aplicarRol(rol);
}

/** Correos activos contra los que probar el código. */
async function cuentasParaLogin() {
  const { data, error } = await supabase.rpc("decero_cuentas_login");
  if (error) throw error;
  return (data || []).map((r) => r.email).filter(Boolean);
}

/** Ficha del usuario que acaba de entrar (nombre y rol). */
async function perfilDe(userId, email) {
  const { data, error } = await supabase
    .from("usuarios")
    .select("nombre, rol, activo")
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) {
    // Cuenta creada a mano en Supabase que todavía no está en `usuarios`:
    // entra con permisos mínimos en vez de dejar la app inservible.
    return { nombre: email, rol: "lectura", huerfano: true };
  }
  return { nombre: data.nombre, rol: data.rol, activo: data.activo };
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

    try {
      const correos = await cuentasParaLogin();
      if (!correos.length) {
        mostrarError(
          "Todavía no hay ningún usuario dado de alta.\n" +
            "Crea la primera cuenta en Supabase y ejecuta supabase/migracion-usuarios.sql."
        );
        return;
      }

      // El código no dice a qué cuenta pertenece: se prueba contra cada una
      // hasta que alguna lo acepte.
      let entro = false;
      for (const email of correos) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (!error && data && data.session) {
          entro = true;
          break;
        }
      }
      if (!entro) {
        mostrarError("Código incorrecto.");
        loginCodigo.value = "";
        loginCodigo.focus();
      }
      // Si entró, onAuthStateChange se encarga de mostrar la app.
    } catch (err) {
      mostrarError("No se pudo conectar con el servidor.\n\nDetalle: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Entrar";
    }
  });

  btnLogout.addEventListener("click", async () => {
    await supabase.auth.signOut();
  });

  if (!CONFIGURADO) {
    mostrarError("Falta configurar la conexión a Supabase en js/config.js (SUPABASE_URL y SUPABASE_ANON_KEY).");
    return;
  }

  let sesionActivaId = null;

  supabase.auth.onAuthStateChange(async (_event, session) => {
    if (session && session.user) {
      const perfil = await perfilDe(session.user.id, session.user.email);

      // Una cuenta desactivada no debe poder seguir dentro.
      if (perfil.activo === false) {
        await supabase.auth.signOut();
        mostrarError("Tu cuenta está desactivada. Habla con un administrador.");
        return;
      }

      usuarioSesion = {
        id: session.user.id,
        email: session.user.email,
        rol: perfil.rol,
        nombre: perfil.nombre,
      };
      if (sesionActivaId !== session.user.id) {
        sesionActivaId = session.user.id;
        mostrarApp(perfil.rol);
        onLogin(perfil.rol);
      } else {
        mostrarApp(perfil.rol);
      }
      if (perfil.huerfano) {
        mostrarError("");
        alert(
          "Tu cuenta existe en Supabase pero no está dada de alta en el sistema.\n\n" +
            "Entraste con permisos de solo lectura. Pídele a un administrador que te dé de alta en 👤 Usuarios."
        );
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
