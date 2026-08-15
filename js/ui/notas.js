import { state } from "../state.js";
import { cargarNotas, guardarNotas, suscribirNotas } from "../api.js";
import { getUsuarioActual } from "../auth.js";
import { supabase } from "../supabaseClient.js";

const overlay = document.getElementById("modalNotasOverlay");
const textarea = document.getElementById("notasTexto");
const estado = document.getElementById("notasEstado");

let guardarTimer = null;
let canal = null;

document.getElementById("btnNotas").addEventListener("click", () => {
  textarea.value = state.notas || "";
  estado.textContent = "";
  overlay.classList.add("active");
});
document.getElementById("btnCerrarNotas").addEventListener("click", () => overlay.classList.remove("active"));
overlay.addEventListener("click", (e) => {
  if (e.target === overlay) overlay.classList.remove("active");
});

// Se guarda con una pequeña espera para no escribir en la base en cada tecla.
textarea.addEventListener("input", () => {
  estado.textContent = "Escribiendo…";
  if (guardarTimer) clearTimeout(guardarTimer);
  guardarTimer = setTimeout(async () => {
    try {
      const u = getUsuarioActual();
      await guardarNotas(textarea.value, u ? u.nombre : "");
      estado.textContent = "Guardado ✓";
    } catch (e) {
      estado.textContent = "Error al guardar: " + e.message;
    }
  }, 700);
});

// Red de seguridad por si el aviso en vivo de las notas no llegó.
export async function refrescarNotas() {
  try {
    await cargarNotas();
    // Nunca pisar lo que el usuario está escribiendo ahora mismo.
    if (document.activeElement !== textarea) textarea.value = state.notas || "";
  } catch (e) {
    // Sin notas disponibles: no se molesta al usuario.
  }
}

export async function initNotas() {
  try {
    await cargarNotas();
    if (document.activeElement !== textarea) textarea.value = state.notas || "";
  } catch (e) {
    estado.textContent = "No se pudieron cargar las notas. ¿Corriste supabase/schema.sql?";
    return;
  }
  if (canal) {
    supabase.removeChannel(canal);
    canal = null;
  }
  canal = suscribirNotas((row) => {
    if (document.activeElement !== textarea) textarea.value = state.notas || "";
    if (row && row.actualizado_por) estado.textContent = `Última edición: ${row.actualizado_por}`;
  });
}
