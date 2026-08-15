// 📱 Clientes de redes sociales.
//
// Esta área no funciona por pedidos sueltos como los talleres, sino por
// mensualidad: cada cliente tiene un plan, un monto y un día de corte, y por
// cada mes se registra cuánto se cobró y cuánto contenido se entregó. Por eso
// tiene su propia pantalla en vez de un tablero.
import {
  state,
  PLAN_REDES_LABEL,
  ESTADO_REDES_LABEL,
  RED_LABEL,
  TIPOS_ENTREGABLE,
  ENTREGABLE_LABEL,
  mensualidadesDe,
  mensualidadDelPeriodo,
  deudaRedes,
  cobradoRedes,
  facturadoRedes,
  faltaMensualidadDelMes,
  totalComprometidoRedes,
  totalEntregables,
} from "../state.js";
import {
  money,
  fmtNum,
  escapeHtml,
  fechaLegible,
  periodoLegible,
  clavePeriodoMes,
  statCardHtml,
} from "../utils.js";
import { eliminarClienteRedes, guardarMensualidad, eliminarMensualidad } from "../api.js";
import { render } from "../render.js";
import { abrirNuevoRedes, abrirEditarRedes, abrirMensualidad } from "../modales/redes.js";

let filtroTexto = "";
let filtroEstado = "todos";
let clienteAbierto = null;

export function getClienteRedesAbierto() {
  return clienteAbierto;
}
export function setClienteRedesAbierto(id) {
  clienteAbierto = id;
}

// ============================================================
// LISTA DE CLIENTES
// ============================================================
export function renderRedes() {
  if (clienteAbierto && state.redes.some((c) => c.id === clienteAbierto)) {
    abrirDetalleRedes(clienteAbierto);
    return;
  }
  clienteAbierto = null;
  document.getElementById("redesListaVista").style.display = "";
  document.getElementById("redesDetalleVista").style.display = "none";

  const activos = state.redes.filter((c) => c.estado === "activo");
  const porCobrar = state.redes.reduce((s, c) => s + deudaRedes(c), 0);
  const cobrado = state.redes.reduce((s, c) => s + cobradoRedes(c), 0);
  const sinGenerar = state.redes.filter((c) => faltaMensualidadDelMes(c)).length;

  document.getElementById("redesResumen").innerHTML =
    statCardHtml("🟢 Clientes activos", fmtNum(activos.length)) +
    statCardHtml("💼 Comprometido al mes", money(totalComprometidoRedes())) +
    statCardHtml("⚠️ Por cobrar", money(porCobrar)) +
    statCardHtml("✅ Cobrado histórico", money(cobrado)) +
    statCardHtml("🗓️ Sin generar este mes", fmtNum(sinGenerar));

  const grid = document.getElementById("redesGrid");
  const texto = filtroTexto.trim().toLowerCase();
  const visibles = state.redes
    .filter((c) => !texto || c.cliente.toLowerCase().includes(texto))
    .filter((c) => {
      if (filtroEstado === "debe") return deudaRedes(c) > 0;
      if (filtroEstado === "todos") return true;
      return c.estado === filtroEstado;
    })
    // Primero los activos, y dentro de cada grupo por orden alfabético.
    .sort((a, b) => {
      const orden = { activo: 0, pausado: 1, finalizado: 2 };
      if (orden[a.estado] !== orden[b.estado]) return orden[a.estado] - orden[b.estado];
      return a.cliente.localeCompare(b.cliente, "es");
    });

  if (!visibles.length) {
    grid.innerHTML = `<div class="empty-state">No hay clientes de redes que coincidan.<br>Usa "➕ Nuevo cliente" para dar de alta una cuenta.</div>`;
    return;
  }

  grid.innerHTML = visibles.map(tarjetaRedesHtml).join("");
  grid.querySelectorAll("[data-abrir]").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest("button")) return; // los botones tienen lo suyo
      abrirDetalleRedes(card.dataset.abrir);
    });
  });
  grid.querySelectorAll("[data-editar]").forEach((b) =>
    b.addEventListener("click", () => abrirEditarRedes(b.dataset.editar))
  );
  grid.querySelectorAll("[data-mensualidad]").forEach((b) =>
    b.addEventListener("click", () => abrirMensualidad(b.dataset.mensualidad))
  );
  grid.querySelectorAll("[data-eliminar]").forEach((b) =>
    b.addEventListener("click", () => confirmarEliminar(b.dataset.eliminar))
  );
}

function tarjetaRedesHtml(c) {
  const deuda = deudaRedes(c);
  const mens = mensualidadesDe(c.id);
  const ultima = mens[0];
  const falta = faltaMensualidadDelMes(c);
  const comprometido = totalEntregables(c.entregables);

  return `
    <div class="redes-card neu-raised ${c.estado}" data-abrir="${c.id}">
      <div class="card-top">
        <div>
          <div class="redes-nombre">${escapeHtml(c.cliente)}</div>
          <div class="redes-plan">${PLAN_REDES_LABEL[c.plan] || c.plan}${c.planNombre ? " · " + escapeHtml(c.planNombre) : ""}</div>
        </div>
        <span class="badge ${c.estado === "activo" ? "pagado" : c.estado === "pausado" ? "aviso" : ""}">${ESTADO_REDES_LABEL[c.estado] || c.estado}</span>
      </div>

      <div class="redes-monto">${money(c.montoMensual)} <small>/ mes</small></div>

      ${c.redes.length ? `<div class="card-chips">${c.redes.map((r) => `<span class="badge">${RED_LABEL[r] || r}</span>`).join("")}</div>` : ""}

      <div class="redes-lineas">
        <div class="redes-linea"><span>Corte del mes</span><b>día ${c.diaCorte}</b></div>
        <div class="redes-linea"><span>Entregables/mes</span><b>${comprometido ? fmtNum(comprometido) + " piezas" : "sin definir"}</b></div>
        <div class="redes-linea"><span>Último mes</span><b>${ultima ? periodoLegible(ultima.periodo) : "sin registrar"}</b></div>
        <div class="redes-linea"><span>Saldo</span><b class="${deuda > 0 ? "cliente-deuda debe" : "cliente-deuda al-dia"}">${deuda > 0 ? money(deuda) : "✔ Al día"}</b></div>
      </div>

      ${falta ? `<span class="badge aviso">🗓️ Falta generar ${periodoLegible(clavePeriodoMes())}</span>` : ""}

      <div class="redes-acciones">
        <button type="button" class="neu-btn icon" data-mensualidad="${c.id}" title="Registrar mensualidad">🧾</button>
        <button type="button" class="neu-btn icon" data-editar="${c.id}" title="Editar cliente">✏️</button>
        <button type="button" class="neu-btn icon danger" data-eliminar="${c.id}" title="Eliminar cliente">🗑️</button>
      </div>
    </div>`;
}

async function confirmarEliminar(id) {
  const c = state.redes.find((x) => x.id === id);
  if (!c) return;
  const n = mensualidadesDe(id).length;
  const aviso = n
    ? `\n\nSe borrarán también sus ${n} mensualidad${n === 1 ? "" : "es"} registrada${n === 1 ? "" : "s"}.`
    : "";
  if (!confirm(`¿Eliminar la cuenta de "${c.cliente}"?${aviso}\n\nEsta acción no se puede deshacer.`)) return;
  await eliminarClienteRedes(id);
  clienteAbierto = null;
  render();
}

// ============================================================
// FICHA DE UN CLIENTE (con su historial de mensualidades)
// ============================================================
export function abrirDetalleRedes(id) {
  const c = state.redes.find((x) => x.id === id);
  if (!c) {
    clienteAbierto = null;
    renderRedes();
    return;
  }
  clienteAbierto = id;
  document.getElementById("redesListaVista").style.display = "none";
  document.getElementById("redesDetalleVista").style.display = "";

  const mens = mensualidadesDe(id);
  const deuda = deudaRedes(c);
  const comprometidoMes = totalEntregables(c.entregables);

  const detalleCompromiso = TIPOS_ENTREGABLE.filter((k) => Number(c.entregables[k]) > 0)
    .map((k) => `<span class="badge">${ENTREGABLE_LABEL[k]}: ${fmtNum(c.entregables[k])}</span>`)
    .join("");

  document.getElementById("redesDetalleContenido").innerHTML = `
    <div class="detalle-header">
      <h2>${escapeHtml(c.cliente)}</h2>
      <div class="card-chips">
        <span class="badge ${c.estado === "activo" ? "pagado" : c.estado === "pausado" ? "aviso" : ""}">${ESTADO_REDES_LABEL[c.estado]}</span>
        <span class="badge marca">${PLAN_REDES_LABEL[c.plan] || c.plan}</span>
        ${c.telefono ? `<span class="badge">📞 ${escapeHtml(c.telefono)}</span>` : ""}
      </div>
    </div>

    <div class="detalle-resumen-grid">
      ${statCardHtml("💼 Monto mensual", money(c.montoMensual))}
      ${statCardHtml("💵 Facturado total", money(facturadoRedes(c)))}
      ${statCardHtml("✅ Cobrado", money(cobradoRedes(c)))}
      ${statCardHtml("⚠️ Por cobrar", money(deuda))}
    </div>

    <div class="detalle-seccion">
      <h3>📋 Del acuerdo</h3>
      <div class="detalle-item neu-raised">
        <div class="detalle-item-mid">
          <span>Día de corte: <b>${c.diaCorte}</b></span>
          <span>Inicio: <b>${c.fechaInicio ? fechaLegible(c.fechaInicio) : "sin fecha"}</b></span>
          ${c.fechaFin ? `<span>Fin: <b>${fechaLegible(c.fechaFin)}</b></span>` : ""}
        </div>
        ${c.redes.length ? `<div class="card-chips">${c.redes.map((r) => `<span class="badge">${RED_LABEL[r] || r}</span>`).join("")}</div>` : `<div class="sin-pagos">No se ha indicado qué redes se manejan.</div>`}
        <div class="detalle-item-sub">Entregables comprometidos: <b>${comprometidoMes ? fmtNum(comprometidoMes) + " piezas al mes" : "sin definir"}</b></div>
        ${detalleCompromiso ? `<div class="card-chips">${detalleCompromiso}</div>` : ""}
        ${c.descripcion ? `<div class="card-desc">${escapeHtml(c.descripcion)}</div>` : ""}
        ${c.notas ? `<div class="detalle-item-sub">📝 ${escapeHtml(c.notas)}</div>` : ""}
        <div class="detalle-item-acciones">
          <button type="button" class="neu-btn small" id="btnEditarEsteRedes">✏️ Editar cliente</button>
          <button type="button" class="neu-btn small primary" id="btnNuevaMensualidad">🧾 Registrar mensualidad</button>
        </div>
      </div>
    </div>

    <div class="detalle-seccion">
      <h3>🧾 Mensualidades (${mens.length})</h3>
      ${mens.length ? `<div class="mens-lista">${mens.map(filaMensualidadHtml).join("")}</div>` : `<div class="sin-pagos">Todavía no hay mensualidades registradas para este cliente.</div>`}
    </div>
  `;

  document.getElementById("btnEditarEsteRedes").addEventListener("click", () => abrirEditarRedes(id));
  document.getElementById("btnNuevaMensualidad").addEventListener("click", () => abrirMensualidad(id));

  document.querySelectorAll("#redesDetalleContenido [data-editar-mens]").forEach((b) =>
    b.addEventListener("click", () => abrirMensualidad(id, b.dataset.editarMens))
  );
  document.querySelectorAll("#redesDetalleContenido [data-cobrar-mens]").forEach((b) =>
    b.addEventListener("click", () => marcarCobrada(id, b.dataset.cobrarMens))
  );
  document.querySelectorAll("#redesDetalleContenido [data-borrar-mens]").forEach((b) =>
    b.addEventListener("click", () => confirmarBorrarMensualidad(b.dataset.borrarMens))
  );
}

function filaMensualidadHtml(m) {
  const entregado = TIPOS_ENTREGABLE.filter((k) => Number(m.entregado[k]) > 0)
    .map((k) => `${ENTREGABLE_LABEL[k]}: ${fmtNum(m.entregado[k])}`)
    .join(" · ");
  return `
    <div class="mens-fila ${m.pagado ? "pagada" : ""}">
      <span class="mens-periodo">${periodoLegible(m.periodo)}</span>
      <span class="mens-monto">${money(m.monto)}</span>
      <span class="badge ${m.pagado ? "pagado" : "debe"}">${m.pagado ? "✔ Cobrada" + (m.fechaPago ? " · " + fechaLegible(m.fechaPago) : "") : "⚠️ Pendiente"}</span>
      <span class="mens-entregado">${entregado || "Sin contenido registrado"}${m.notas ? " — " + escapeHtml(m.notas) : ""}</span>
      <span class="mens-acciones">
        ${!m.pagado ? `<button type="button" class="neu-btn icon" data-cobrar-mens="${m.periodo}" title="Marcar como cobrada">✔</button>` : ""}
        <button type="button" class="neu-btn icon" data-editar-mens="${m.periodo}" title="Editar mensualidad">✏️</button>
        <button type="button" class="neu-btn icon danger" data-borrar-mens="${m.id}" title="Eliminar mensualidad">🗑️</button>
      </span>
    </div>`;
}

async function marcarCobrada(redesId, periodo) {
  const m = mensualidadDelPeriodo(redesId, periodo);
  if (!m) return;
  await guardarMensualidad(redesId, periodo, {
    monto: m.monto,
    pagado: true,
    fechaPago: new Date().toISOString(),
    entregado: m.entregado,
    notas: m.notas,
  });
  render();
}

async function confirmarBorrarMensualidad(id) {
  if (!confirm("¿Eliminar esta mensualidad? Esta acción no se puede deshacer.")) return;
  await eliminarMensualidad(id);
  render();
}

// ============================================================
// CABLEADO
// ============================================================
document.getElementById("buscadorRedes").addEventListener("input", (e) => {
  filtroTexto = e.target.value;
  clienteAbierto = null;
  renderRedes();
});

document.getElementById("filtroEstadoRedes").addEventListener("click", (e) => {
  const btn = e.target.closest(".filtro-pago-btn");
  if (!btn) return;
  filtroEstado = btn.dataset.filtro;
  document
    .querySelectorAll("#filtroEstadoRedes .filtro-pago-btn")
    .forEach((b) => b.classList.toggle("active", b.dataset.filtro === filtroEstado));
  clienteAbierto = null;
  renderRedes();
});

document.getElementById("btnVolverRedes").addEventListener("click", () => {
  clienteAbierto = null;
  renderRedes();
});

document.getElementById("btnNuevoRedes").addEventListener("click", abrirNuevoRedes);
