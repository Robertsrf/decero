// Tema claro / oscuro.
//
// La marca de Decero es negro + amarillo + blanco, así que los dos temas se ven
// igual de "de la casa": en claro manda el blanco con textos negros, en oscuro
// manda el negro con textos blancos. El amarillo (#FFEE00) es el acento en los
// dos, siempre con texto negro encima (sobre blanco no se lee).
//
// Se recuerda la elección en el navegador. Si nunca eligieron, se usa lo que
// tenga puesto el sistema operativo.
const CLAVE = "decero_tema";
const raiz = document.documentElement;

function preferenciaSistema() {
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "oscuro" : "claro";
}

// localStorage puede fallar (modo privado de algunos navegadores). Si pasa, el
// tema simplemente no se recuerda entre visitas.
function leerGuardado() {
  try {
    const v = localStorage.getItem(CLAVE);
    return v === "claro" || v === "oscuro" ? v : null;
  } catch {
    return null;
  }
}
function guardar(tema) {
  try {
    localStorage.setItem(CLAVE, tema);
  } catch {
    /* sin guardar */
  }
}

export function temaActual() {
  return raiz.getAttribute("data-tema") === "oscuro" ? "oscuro" : "claro";
}

// Avisa a quien necesite repintarse (los gráficos leen colores del CSS).
const oyentes = new Set();
export function alCambiarTema(fn) {
  oyentes.add(fn);
}

export function aplicarTema(tema) {
  const valor = tema === "oscuro" ? "oscuro" : "claro";
  raiz.setAttribute("data-tema", valor);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", valor === "oscuro" ? "#0B0B0B" : "#FFEE00");
  // Hay dos botones de tema: el de la cabecera y el de la pantalla de login.
  ["btnTema", "btnTemaLogin"].forEach((id) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.textContent = valor === "oscuro" ? "☀️" : "🌙";
    btn.title = valor === "oscuro" ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
    btn.setAttribute("aria-label", btn.title);
  });
  oyentes.forEach((fn) => {
    try {
      fn(valor);
    } catch {
      /* que un oyente falle no debe romper el cambio de tema */
    }
  });
}

export function alternarTema() {
  const nuevo = temaActual() === "oscuro" ? "claro" : "oscuro";
  aplicarTema(nuevo);
  guardar(nuevo);
}

// Arranque: lo guardado manda; si no hay nada, lo que diga el sistema.
aplicarTema(leerGuardado() || preferenciaSistema());

// Si nunca eligieron a mano y el sistema cambia (modo noche automático), se sigue.
if (window.matchMedia) {
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    if (!leerGuardado()) aplicarTema(e.matches ? "oscuro" : "claro");
  });
}

const btnTema = document.getElementById("btnTema");
if (btnTema) btnTema.addEventListener("click", alternarTema);
