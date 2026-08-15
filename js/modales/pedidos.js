// Formularios de las tres áreas de producción.
//
// Los tres pedidos comparten la misma columna vertebral (cliente, fechas,
// líneas de cantidad × precio, abono) y se diferencian en poco: los arreglos
// llevan ocasión, dedicatoria y delivery; las camisas, técnica, género y talla;
// la sublimación, el artículo. Así que hay un solo módulo con la parte común y
// tres pequeñas configuraciones para lo propio de cada una.
import {
  state,
  historialPagos,
  TIPOS_ARREGLO,
  TIPO_ARREGLO_LABEL,
  OCASIONES,
  OCASION_LABEL,
  ARTICULOS_SUBLIMACION,
  ARTICULO_SUBLIMACION_LABEL,
  TECNICAS_CAMISA,
  TECNICA_CAMISA_LABEL,
  GENEROS,
  tallasPorGenero,
} from "../state.js";
import {
  money,
  escapeHtml,
  toInputDate,
  fechaInputToISO,
  renderHistorialAbonos,
  marcarCampo,
  enfocarPrimerInvalido,
} from "../utils.js";
import { TABLAS, crearPedido, actualizarPedido, eliminarAbono } from "../api.js";
import { render } from "../render.js";

const el = (id) => document.getElementById(id);

function opciones(claves, etiquetas, seleccion) {
  return claves
    .map((k) => `<option value="${k}"${k === seleccion ? " selected" : ""}>${etiquetas[k] || k}</option>`)
    .join("");
}

// ============================================================
// LO PROPIO DE CADA ÁREA
// ============================================================
const AREAS = {
  arreglos: {
    prefijo: "arreglo",
    Prefijo: "Arreglo",
    tituloNuevo: "Nuevo pedido de arreglo",
    tituloEditar: "Editar pedido de arreglo",
    claseLinea: "arreglo-line",
    conTelefono: true,
    minimoLineas: "Agrega al menos una pieza al pedido.",
    textoLinea: "pieza",

    // Campos extra que se leen y se escriben además de los comunes.
    leerExtra: () => ({
      ocasion: el("arregloOcasion").value,
      dedicatoria: el("arregloDedicatoria").value.trim(),
      entregaTipo: el("arregloEntregaTipo").value,
      direccionEntrega: el("arregloDireccion").value.trim(),
      costoDelivery: el("arregloEntregaTipo").value === "delivery" ? Number(el("arregloCostoDelivery").value) || 0 : 0,
    }),
    pintarExtra: (p) => {
      el("arregloOcasion").value = p ? p.ocasion || "otro" : "otro";
      el("arregloDedicatoria").value = p ? p.dedicatoria || "" : "";
      el("arregloEntregaTipo").value = p ? p.entregaTipo || "retira" : "retira";
      el("arregloDireccion").value = p ? p.direccionEntrega || "" : "";
      el("arregloCostoDelivery").value = p ? p.costoDelivery || 0 : 0;
      aplicarEntregaArreglo();
    },
    prepararSelects: () => {
      el("arregloOcasion").innerHTML = opciones(OCASIONES, OCASION_LABEL);
    },

    lineaHtml: (it) => `
      <div>
        <label>Tipo</label>
        <select class="in-tipo">${opciones(TIPOS_ARREGLO, TIPO_ARREGLO_LABEL, it ? it.tipo : "arreglo_floral")}</select>
      </div>
      <div>
        <label>Detalle</label>
        <input type="text" class="in-desc" value="${escapeHtml(it ? it.descripcion : "")}" placeholder="Flores, colores, tamaño...">
      </div>
      <div>
        <label>Cantidad</label>
        <input type="number" class="in-cant" min="1" step="1" value="${it ? it.cantidad : 1}">
      </div>
      <div>
        <label>Precio unit.</label>
        <input type="number" class="in-precio" min="0" step="0.01" value="${it ? it.precioUnitario : 0}">
      </div>
      <div><button type="button" class="neu-btn icon danger in-quitar" title="Quitar">🗑️</button></div>`,
    leerLinea: (row) => ({
      tipo: row.querySelector(".in-tipo").value,
      descripcion: row.querySelector(".in-desc").value.trim(),
    }),

    // Los arreglos suman el delivery al total del pedido.
    extraTotal: () => (el("arregloEntregaTipo").value === "delivery" ? Number(el("arregloCostoDelivery").value) || 0 : 0),
    pintarResumenExtra: (extra) => {
      el("arregloResumenDelivery").textContent = money(extra);
    },
  },

  camisas: {
    prefijo: "camisa",
    Prefijo: "Camisa",
    tituloNuevo: "Nuevo pedido de camisas",
    tituloEditar: "Editar pedido de camisas",
    claseLinea: "camisa-line",
    conTelefono: true,
    minimoLineas: "Agrega al menos una línea de camisa.",
    textoLinea: "línea",

    leerExtra: () => ({ tecnica: el("camisaTecnica").value }),
    pintarExtra: (p) => {
      el("camisaTecnica").value = p ? p.tecnica || "full_print" : "full_print";
    },
    prepararSelects: () => {
      el("camisaTecnica").innerHTML = opciones(TECNICAS_CAMISA, TECNICA_CAMISA_LABEL);
    },

    lineaHtml: (it) => `
      <div>
        <label>Género</label>
        <select class="in-genero">${GENEROS.map((g) => `<option value="${g}"${it && it.genero === g ? " selected" : ""}>${g}</option>`).join("")}</select>
      </div>
      <div>
        <label>Talla</label>
        <select class="in-talla"></select>
      </div>
      <div>
        <label>Detalle</label>
        <input type="text" class="in-desc" value="${escapeHtml(it ? it.descripcion : "")}" placeholder="Diseño, tela...">
      </div>
      <div>
        <label>Cantidad</label>
        <input type="number" class="in-cant" min="1" step="1" value="${it ? it.cantidad : 1}">
      </div>
      <div>
        <label>Precio unit.</label>
        <input type="number" class="in-precio" min="0" step="0.01" value="${it ? it.precioUnitario : 0}">
      </div>
      <div><button type="button" class="neu-btn icon danger in-quitar" title="Quitar">🗑️</button></div>`,
    // Las tallas dependen del género elegido, así que la línea se termina de
    // armar después de insertarla.
    despuesDeLinea: (row, it) => {
      const selGenero = row.querySelector(".in-genero");
      const selTalla = row.querySelector(".in-talla");
      const poblar = (preseleccion) => {
        const tallas = tallasPorGenero(selGenero.value);
        selTalla.innerHTML = tallas
          .map((t) => `<option value="${t}"${t === preseleccion ? " selected" : ""}>${t}</option>`)
          .join("");
      };
      poblar(it ? it.talla : "");
      selGenero.addEventListener("change", () => poblar());
    },
    leerLinea: (row) => ({
      genero: row.querySelector(".in-genero").value,
      talla: row.querySelector(".in-talla").value,
      descripcion: row.querySelector(".in-desc").value.trim(),
    }),
  },

  sublimacion: {
    prefijo: "sublimacion",
    Prefijo: "Sublimacion",
    tituloNuevo: "Nuevo pedido de sublimación",
    tituloEditar: "Editar pedido de sublimación",
    claseLinea: "sublimacion-line",
    conTelefono: false,
    minimoLineas: "Agrega al menos un artículo al pedido.",
    textoLinea: "artículo",

    leerExtra: () => ({}),
    pintarExtra: () => {},
    prepararSelects: () => {},

    lineaHtml: (it) => `
      <div>
        <label>Artículo</label>
        <select class="in-articulo">${opciones(ARTICULOS_SUBLIMACION, ARTICULO_SUBLIMACION_LABEL, it ? it.articulo : "taza_11")}</select>
      </div>
      <div>
        <label>Detalle</label>
        <input type="text" class="in-desc" value="${escapeHtml(it ? it.descripcion : "")}" placeholder="Diseño, color, nombre...">
      </div>
      <div>
        <label>Cantidad</label>
        <input type="number" class="in-cant" min="1" step="1" value="${it ? it.cantidad : 1}">
      </div>
      <div>
        <label>Precio unit.</label>
        <input type="number" class="in-precio" min="0" step="0.01" value="${it ? it.precioUnitario : 0}">
      </div>
      <div><button type="button" class="neu-btn icon danger in-quitar" title="Quitar">🗑️</button></div>`,
    leerLinea: (row) => ({
      articulo: row.querySelector(".in-articulo").value,
      descripcion: row.querySelector(".in-desc").value.trim(),
    }),
  },
};

// ============================================================
// LÍNEAS DEL PEDIDO
// ============================================================
let contadorLinea = 0;

function contenedorItems(cual) {
  return el(AREAS[cual].prefijo + "Items");
}

function agregarLinea(cual, it) {
  const area = AREAS[cual];
  contadorLinea++;
  const row = document.createElement("div");
  row.className = "item-line " + area.claseLinea;
  row.innerHTML = area.lineaHtml(it);
  contenedorItems(cual).appendChild(row);

  if (area.despuesDeLinea) area.despuesDeLinea(row, it);

  row.querySelector(".in-quitar").addEventListener("click", () => {
    if (contenedorItems(cual).children.length <= 1) {
      alert(`El pedido debe tener al menos una ${area.textoLinea}.`);
      return;
    }
    row.remove();
    actualizarResumen(cual);
  });
  row.addEventListener("input", () => actualizarResumen(cual));
}

function actualizarResumen(cual) {
  const area = AREAS[cual];
  let cant = 0;
  let total = 0;
  contenedorItems(cual)
    .querySelectorAll(".item-line")
    .forEach((row) => {
      const c = Number(row.querySelector(".in-cant").value) || 0;
      const pr = Number(row.querySelector(".in-precio").value) || 0;
      cant += c;
      total += c * pr;
    });
  const extra = area.extraTotal ? area.extraTotal() : 0;
  if (area.pintarResumenExtra) area.pintarResumenExtra(extra);
  el(area.prefijo + "ResumenCantidad").textContent = cant;
  el(area.prefijo + "ResumenTotal").textContent = money(total + extra);
}

// ============================================================
// ABRIR / CERRAR
// ============================================================
function overlay(cual) {
  return el("modal" + AREAS[cual].Prefijo + "Overlay");
}

export function abrirNuevo(cual) {
  const area = AREAS[cual];
  const form = el("form" + area.Prefijo);
  form.reset();
  el(area.prefijo + "Id").value = "";
  el("modal" + area.Prefijo + "Titulo").textContent = area.tituloNuevo;
  el(area.prefijo + "FechaInicio").value = toInputDate();
  el(area.prefijo + "FechaEntrega").value = "";
  el(area.prefijo + "AvisoDias").value = "";
  el(area.prefijo + "Abono").value = 0;
  el(area.prefijo + "HistorialAbonos").innerHTML = "";
  area.pintarExtra(null);
  contenedorItems(cual).innerHTML = "";
  agregarLinea(cual);
  actualizarResumen(cual);
  overlay(cual).classList.add("active");
  el(area.prefijo + "Cliente").focus();
}

export function abrirEditar(cual, id) {
  const area = AREAS[cual];
  const p = state[TABLAS[cual].stateKey].find((x) => x.id === id);
  if (!p) return;
  const form = el("form" + area.Prefijo);
  form.reset();

  el(area.prefijo + "Id").value = p.id;
  el("modal" + area.Prefijo + "Titulo").textContent = area.tituloEditar;
  el(area.prefijo + "Cliente").value = p.cliente.nombre;
  if (area.conTelefono) {
    el(area.prefijo + "Telefono").value = p.cliente.telefono || "";
    el(area.prefijo + "Notas").value = p.cliente.notas || "";
  }
  el(area.prefijo + "Descripcion").value = p.descripcion || "";
  el(area.prefijo + "FechaInicio").value = toInputDate(p.fechaInicio || p.creado);
  el(area.prefijo + "FechaEntrega").value = p.fechaEntrega ? toInputDate(p.fechaEntrega) : "";
  el(area.prefijo + "AvisoDias").value = p.avisoDias == null ? "" : p.avisoDias;
  el(area.prefijo + "Abono").value = p.abono || 0;
  area.pintarExtra(p);

  contenedorItems(cual).innerHTML = "";
  if (p.items.length) p.items.forEach((it) => agregarLinea(cual, it));
  else agregarLinea(cual);
  actualizarResumen(cual);
  pintarHistorial(cual, p);
  overlay(cual).classList.add("active");
}

function cerrar(cual) {
  overlay(cual).classList.remove("active");
}

function pintarHistorial(cual, p) {
  const area = AREAS[cual];
  const entidad = TABLAS[cual].entidad;
  renderHistorialAbonos(area.prefijo + "HistorialAbonos", historialPagos(p, entidad), async (entry) => {
    if (!confirm(`¿Eliminar el abono de ${money(entry.monto)}${entry.nota === "Abono inicial" ? " (inicial)" : ""}? Esta acción no se puede deshacer.`)) return;
    await eliminarAbono(entry.entidadTipo, entry.entidadId, entry.pagoId);
    const actualizado = state[TABLAS[cual].stateKey].find((x) => x.id === p.id);
    if (!actualizado) {
      cerrar(cual);
      render();
      return;
    }
    el(area.prefijo + "Abono").value = actualizado.abono || 0;
    pintarHistorial(cual, actualizado);
    actualizarResumen(cual);
    render();
  });
}

// ============================================================
// GUARDAR
// ============================================================
async function guardar(cual, e) {
  e.preventDefault();
  const area = AREAS[cual];
  const form = el("form" + area.Prefijo);

  const clienteEl = el(area.prefijo + "Cliente");
  const nombre = clienteEl.value.trim();
  let valido = marcarCampo(clienteEl, !!nombre);

  const items = [];
  contenedorItems(cual)
    .querySelectorAll(".item-line")
    .forEach((row) => {
      const cantEl = row.querySelector(".in-cant");
      const precioEl = row.querySelector(".in-precio");
      const cantidad = Number(cantEl.value);
      const precioUnitario = Number(precioEl.value);
      valido = marcarCampo(cantEl, cantidad >= 1) && valido;
      valido = marcarCampo(precioEl, !isNaN(precioUnitario) && precioUnitario >= 0) && valido;
      items.push({ ...area.leerLinea(row), cantidad, precioUnitario });
    });

  if (!items.length) {
    alert(area.minimoLineas);
    return;
  }
  if (!valido) {
    enfocarPrimerInvalido(form);
    return;
  }

  const extra = area.leerExtra();
  const datos = {
    cliente: {
      nombre,
      telefono: area.conTelefono ? el(area.prefijo + "Telefono").value.trim() : "",
      notas: area.conTelefono ? el(area.prefijo + "Notas").value.trim() : "",
    },
    descripcion: el(area.prefijo + "Descripcion").value.trim(),
    items,
    abono: Number(el(area.prefijo + "Abono").value) || 0,
    fechaInicio: el(area.prefijo + "FechaInicio").value ? fechaInputToISO(el(area.prefijo + "FechaInicio").value) : null,
    fechaEntrega: el(area.prefijo + "FechaEntrega").value ? fechaInputToISO(el(area.prefijo + "FechaEntrega").value) : null,
    avisoDias: el(area.prefijo + "AvisoDias").value === "" ? null : Number(el(area.prefijo + "AvisoDias").value),
    ...extra,
  };

  // Aviso (no bloqueo): a veces sí se abona de más a propósito.
  const totalLineas = items.reduce((s, it) => s + it.cantidad * it.precioUnitario, 0) + (area.extraTotal ? area.extraTotal() : 0);
  const idExistente = el(area.prefijo + "Id").value;
  const existente = idExistente ? state[TABLAS[cual].stateKey].find((x) => x.id === idExistente) : null;
  const otrosAbonos = existente ? existente.pagos.reduce((s, pg) => s + Number(pg.monto), 0) : 0;
  if (datos.abono + otrosAbonos > totalLineas) {
    const seguir = confirm(
      `El total abonado (${money(datos.abono + otrosAbonos)}) supera el total del pedido (${money(totalLineas)}). ¿Deseas continuar de todas formas?`
    );
    if (!seguir) return;
  }

  const btn = form.querySelector('button[type="submit"]');
  const textoOriginal = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Guardando…";
  try {
    if (existente) await actualizarPedido(cual, existente.id, datos);
    else await crearPedido(cual, datos);
    cerrar(cual);
    render();
  } finally {
    btn.disabled = false;
    btn.textContent = textoOriginal;
  }
}

// ============================================================
// DELIVERY DE LOS ARREGLOS
// El costo y la dirección solo tienen sentido si es delivery.
// ============================================================
function aplicarEntregaArreglo() {
  const esDelivery = el("arregloEntregaTipo").value === "delivery";
  el("arregloCostoDelivery").disabled = !esDelivery;
  el("arregloDireccionWrap").style.display = esDelivery ? "" : "none";
  if (!esDelivery) el("arregloCostoDelivery").value = 0;
  actualizarResumen("arreglos");
}
el("arregloEntregaTipo").addEventListener("change", aplicarEntregaArreglo);
el("arregloCostoDelivery").addEventListener("input", () => actualizarResumen("arreglos"));

// ============================================================
// CABLEADO
// ============================================================
const BOTONES_NUEVO = { arreglos: "btnNuevoArreglo", camisas: "btnNuevaCamisa", sublimacion: "btnNuevaSublimacion" };
const BOTONES_LINEA = {
  arreglos: "btnAgregarLineaArreglo",
  camisas: "btnAgregarLineaCamisa",
  sublimacion: "btnAgregarLineaSublimacion",
};

Object.keys(AREAS).forEach((cual) => {
  const area = AREAS[cual];
  area.prepararSelects();

  el(BOTONES_NUEVO[cual]).addEventListener("click", () => abrirNuevo(cual));
  el(BOTONES_LINEA[cual]).addEventListener("click", () => {
    agregarLinea(cual);
    actualizarResumen(cual);
  });
  el("btnCerrarModal" + area.Prefijo).addEventListener("click", () => cerrar(cual));
  el("btnCancelarModal" + area.Prefijo).addEventListener("click", () => cerrar(cual));
  el("form" + area.Prefijo).addEventListener("submit", (e) => guardar(cual, e));
  // El modal NO se cierra al hacer clic afuera: se perdería el pedido a medio
  // escribir por un clic mal dado.
});
