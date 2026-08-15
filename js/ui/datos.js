// ⚙️ Datos: respaldo, importación, tema y borrado total.
import { state } from "../state.js";
import { importarRespaldo, borrarTodo } from "../api.js";
import { render } from "../render.js";
import { aplicarTema, temaActual, alCambiarTema } from "../tema.js";

// ============================================================
// EXPORTAR
// ============================================================
document.getElementById("btnExportar").addEventListener("click", () => {
  const data = JSON.stringify(
    {
      version: 1,
      generado: new Date().toISOString(),
      arreglos: state.arreglos,
      camisas: state.camisas,
      sublimacion: state.sublimacion,
      redes: state.redes,
      mensualidades: state.mensualidades,
      perdidas: state.perdidas,
    },
    null,
    2
  );
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `decero_respaldo_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

// ============================================================
// IMPORTAR
// ============================================================
document.getElementById("btnImportar").addEventListener("click", () => {
  const input = document.getElementById("inputImportar");
  const file = input.files[0];
  if (!file) {
    alert("Selecciona primero un archivo JSON.");
    return;
  }
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("El archivo no tiene el formato de un respaldo de Decero.");
      }
      const lote = {
        arreglos: Array.isArray(data.arreglos) ? data.arreglos : [],
        camisas: Array.isArray(data.camisas) ? data.camisas : [],
        sublimacion: Array.isArray(data.sublimacion) ? data.sublimacion : [],
        redes: Array.isArray(data.redes) ? data.redes : [],
        mensualidades: Array.isArray(data.mensualidades) ? data.mensualidades : [],
        perdidas: Array.isArray(data.perdidas) ? data.perdidas : [],
      };
      const total = Object.values(lote).reduce((s, arr) => s + arr.length, 0);
      if (!total) throw new Error("El respaldo no contiene ningún registro.");

      const resumen =
        `Esto importará y SUMARÁ a lo que ya existe:\n\n` +
        `🎁 ${lote.arreglos.length} arreglos\n` +
        `👕 ${lote.camisas.length} pedidos de camisas\n` +
        `☕ ${lote.sublimacion.length} pedidos de sublimación\n` +
        `📱 ${lote.redes.length} clientes de redes (${lote.mensualidades.length} mensualidades)\n` +
        `🗑️ ${lote.perdidas.length} pérdidas\n\n¿Continuar?`;
      if (!confirm(resumen)) return;

      const cuentas = await importarRespaldo(lote);
      render();
      alert(
        `Importación terminada:\n\n` +
          `🎁 ${cuentas.arreglos} · 👕 ${cuentas.camisas} · ☕ ${cuentas.sublimacion}\n` +
          `📱 ${cuentas.redes} clientes (${cuentas.mensualidades} mensualidades) · 🗑️ ${cuentas.perdidas}`
      );
    } catch (err) {
      alert("No se pudo importar el archivo.\n\nDetalle: " + err.message);
    } finally {
      input.value = "";
    }
  };
  reader.readAsText(file);
});

// ============================================================
// TEMA
// ============================================================
const botonesTema = document.querySelectorAll(".tema-btn");
function marcarTemaActivo() {
  botonesTema.forEach((b) => b.classList.toggle("activo", b.dataset.tema === temaActual()));
}
botonesTema.forEach((b) => b.addEventListener("click", () => aplicarTema(b.dataset.tema)));
alCambiarTema(marcarTemaActivo);
marcarTemaActivo();

// ============================================================
// BORRAR TODO
// ============================================================
document.getElementById("btnBorrarTodo").addEventListener("click", async () => {
  if (!confirm("¿Seguro que deseas borrar TODOS los datos (arreglos, camisas, sublimación, redes y pérdidas) de TODOS los usuarios?\n\nEsta acción no se puede deshacer.")) return;
  // Dos confirmaciones a propósito: es lo único de la app que no tiene vuelta atrás.
  if (!confirm("Confirma una vez más: se eliminará todo lo guardado en la base de datos.")) return;
  await borrarTodo();
  render();
  alert("Listo. La base de datos quedó vacía.");
});
