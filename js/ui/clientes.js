// 📇 Clientes: una sola ficha por persona con lo que debe y lo que ha
// comprado en las cuatro áreas (arreglos, camisas, sublimación y redes).
import {
  obtenerClientesAgregados,
  deudaCliente,
  facturadoCliente,
  totalPedido,
  totalAbonado,
  saldoPendiente,
  estaPagado,
  historialPagos,
  resumenItems,
  deudaRedes,
  cobradoRedes,
  facturadoRedes,
  mensualidadesDe,
  TIPO_ARREGLO_LABEL,
  ARTICULO_SUBLIMACION_LABEL,
  OCASION_LABEL,
  TECNICA_CAMISA_LABEL,
  PLAN_REDES_LABEL,
  ESTADO_REDES_LABEL,
} from "../state.js";
import { money, escapeHtml, fechaLegible, statCardHtml, pagosListaHtml, fmtNum } from "../utils.js";
import { abrirModalAbono } from "../modales/abono.js";
import { abrirEditar } from "../modales/pedidos.js";
import { abrirEditarRedes } from "../modales/redes.js";

let clienteSeleccionado = null;
export function getClienteSeleccionado() {
  return clienteSeleccionado;
}
export function setClienteSeleccionado(key) {
  clienteSeleccionado = key;
}

// ============================================================
// LISTA
// ============================================================
export function renderClientesGrid() {
  document.getElementById("clientesListaVista").style.display = "";
  document.getElementById("clienteDetalleVista").style.display = "none";

  const grid = document.getElementById("clientesGrid");
  const texto = (document.getElementById("buscadorClientes").value || "").trim().toLowerCase();
  const clientes = obtenerClientesAgregados().filter((c) => !texto || c.nombre.toLowerCase().includes(texto));

  if (!clientes.length) {
    grid.innerHTML = `<div class="empty-state">Todavía no hay clientes registrados.<br>Se van creando solos al guardar pedidos o cuentas de redes.</div>`;
    return;
  }

  grid.innerHTML = clientes
    .map((c) => {
      const d = deudaCliente(c);
      return `
      <div class="cliente-card neu-raised" data-key="${escapeHtml(c.key)}">
        <div class="cliente-nombre">${escapeHtml(c.nombre)}</div>
        ${c.telefono ? `<div class="cliente-resumen"><span>📞 ${escapeHtml(c.telefono)}</span></div>` : ""}
        <div class="cliente-resumen">
          <span>🎁 ${c.arreglos.length}</span>
          <span>👕 ${c.camisas.length}</span>
          <span>☕ ${c.sublimacion.length}</span>
          <span>📱 ${c.redes.length}</span>
        </div>
        <div class="cliente-resumen">
          <span>Saldo pendiente</span>
          <b class="cliente-deuda ${d.total > 0 ? "debe" : "al-dia"}">${d.total > 0 ? money(d.total) : "✔ Al día"}</b>
        </div>
        <div class="cliente-deuda-desglose">
          ${filaDeuda("🎁 Arreglos", d.arreglos)}
          ${filaDeuda("👕 Camisas", d.camisas)}
          ${filaDeuda("☕ Sublimación", d.sublimacion)}
          ${filaDeuda("📱 Redes", d.redes)}
        </div>
      </div>`;
    })
    .join("");

  grid.querySelectorAll(".cliente-card").forEach((card) =>
    card.addEventListener("click", () => abrirDetalleCliente(card.dataset.key))
  );
}

function filaDeuda(label, monto) {
  return `<div class="cliente-deuda-fila"><span>${label}</span><b class="${monto > 0 ? "debe" : "al-dia"}">${monto > 0 ? money(monto) : "Al día"}</b></div>`;
}

// ============================================================
// FICHA
// ============================================================
export function abrirDetalleCliente(key) {
  const c = obtenerClientesAgregados().find((x) => x.key === key);
  if (!c) {
    clienteSeleccionado = null;
    renderClientesGrid();
    return;
  }
  clienteSeleccionado = key;
  document.getElementById("clientesListaVista").style.display = "none";
  document.getElementById("clienteDetalleVista").style.display = "";

  const d = deudaCliente(c);
  const { facturado, cobrado } = facturadoCliente(c);

  const porFecha = (a, b) => new Date(b.fechaInicio || b.creado) - new Date(a.fechaInicio || a.creado);
  const arreglos = [...c.arreglos].sort(porFecha);
  const camisas = [...c.camisas].sort(porFecha);
  const sublimacion = [...c.sublimacion].sort(porFecha);

  document.getElementById("clienteDetalleContenido").innerHTML = `
    <div class="detalle-header">
      <h2>${escapeHtml(c.nombre)}</h2>
      ${c.telefono ? `<span class="badge">📞 ${escapeHtml(c.telefono)}</span>` : ""}
    </div>

    <div class="detalle-resumen-grid">
      ${statCardHtml("💵 Facturado total", money(facturado))}
      ${statCardHtml("✅ Cobrado total", money(cobrado))}
      ${statCardHtml("⚠️ Saldo pendiente", money(d.total))}
    </div>
    <div class="detalle-resumen-grid">
      ${statCardHtml("🎁 Debe en arreglos", money(d.arreglos))}
      ${statCardHtml("👕 Debe en camisas", money(d.camisas))}
      ${statCardHtml("☕ Debe en sublimación", money(d.sublimacion))}
      ${statCardHtml("📱 Debe en redes", money(d.redes))}
    </div>

    ${seccionPedidos("🎁 Arreglos y regalos", "arreglos", arreglos, (p) =>
      [OCASION_LABEL[p.ocasion] || "", resumenItems(p, TIPO_ARREGLO_LABEL, "tipo")].filter(Boolean).join(" · ")
    )}
    ${seccionPedidos("👕 Camisas", "camisas", camisas, (p) =>
      [TECNICA_CAMISA_LABEL[p.tecnica] || "", `${fmtNum(p.items.reduce((s, i) => s + i.cantidad, 0))} camisas`].filter(Boolean).join(" · ")
    )}
    ${seccionPedidos("☕ Sublimación", "sublimacion", sublimacion, (p) =>
      resumenItems(p, ARTICULO_SUBLIMACION_LABEL, "articulo")
    )}
    ${seccionRedes(c.redes)}
  `;

  // Los botones se cablean después de pintar, no con onclick en el HTML.
  document.querySelectorAll("#clienteDetalleContenido [data-abonar]").forEach((b) =>
    b.addEventListener("click", () => abrirModalAbono(b.dataset.entidad, b.dataset.abonar))
  );
  document.querySelectorAll("#clienteDetalleContenido [data-editar]").forEach((b) =>
    b.addEventListener("click", () => abrirEditar(b.dataset.area, b.dataset.editar))
  );
  document.querySelectorAll("#clienteDetalleContenido [data-editar-redes]").forEach((b) =>
    b.addEventListener("click", () => abrirEditarRedes(b.dataset.editarRedes))
  );
}

const ENTIDAD_POR_AREA = { arreglos: "arreglo", camisas: "camisa", sublimacion: "sublimacion" };

function seccionPedidos(titulo, area, lista, subtituloFn) {
  if (!lista.length) {
    return `<div class="detalle-seccion"><h3>${titulo} (0)</h3><div class="sin-pagos">Sin pedidos en esta área.</div></div>`;
  }
  return `
    <div class="detalle-seccion">
      <h3>${titulo} (${lista.length})</h3>
      ${lista
        .map((p) => {
          const pagado = estaPagado(p);
          return `
        <div class="detalle-item neu-raised">
          <div class="detalle-item-top">
            <div>
              <div class="detalle-item-titulo">${p.estado} · ${escapeHtml(subtituloFn(p) || "sin detalle")}</div>
              <div class="detalle-item-sub">${fechaLegible(p.fechaInicio || p.creado)}${p.fechaEntrega ? " · entrega " + fechaLegible(p.fechaEntrega) : ""}</div>
            </div>
            <span class="badge ${pagado ? "pagado" : "debe"}">${pagado ? "✔ Pagado" : "⚠️ Debe " + money(saldoPendiente(p))}</span>
          </div>
          ${p.descripcion ? `<div class="card-desc">${escapeHtml(p.descripcion)}</div>` : ""}
          <div class="detalle-item-mid">
            <span>Total: <b>${money(totalPedido(p))}</b></span>
            <span>Abonado: <b>${money(totalAbonado(p))}</b></span>
          </div>
          ${pagosListaHtml(historialPagos(p, ENTIDAD_POR_AREA[area]))}
          <div class="detalle-item-acciones">
            <button type="button" class="neu-btn small" data-abonar="${p.id}" data-entidad="${ENTIDAD_POR_AREA[area]}" ${pagado ? "disabled" : ""}>💰 Abonar</button>
            <button type="button" class="neu-btn small" data-editar="${p.id}" data-area="${area}">✏️ Editar</button>
          </div>
        </div>`;
        })
        .join("")}
    </div>`;
}

function seccionRedes(lista) {
  if (!lista.length) {
    return `<div class="detalle-seccion"><h3>📱 Redes sociales (0)</h3><div class="sin-pagos">No lleva cuentas de redes con nosotros.</div></div>`;
  }
  return `
    <div class="detalle-seccion">
      <h3>📱 Redes sociales (${lista.length})</h3>
      ${lista
        .map((r) => {
          const deuda = deudaRedes(r);
          const mens = mensualidadesDe(r.id);
          const pendientes = mens.filter((m) => !m.pagado);
          return `
        <div class="detalle-item neu-raised">
          <div class="detalle-item-top">
            <div>
              <div class="detalle-item-titulo">${PLAN_REDES_LABEL[r.plan] || r.plan}${r.planNombre ? " · " + escapeHtml(r.planNombre) : ""}</div>
              <div class="detalle-item-sub">${money(r.montoMensual)} al mes · corte el día ${r.diaCorte} · ${mens.length} mensualidad(es)</div>
            </div>
            <span class="badge ${deuda > 0 ? "debe" : "pagado"}">${deuda > 0 ? "⚠️ Debe " + money(deuda) : "✔ Al día"}</span>
          </div>
          <div class="detalle-item-mid">
            <span>Estado: <b>${ESTADO_REDES_LABEL[r.estado] || r.estado}</b></span>
            <span>Facturado: <b>${money(facturadoRedes(r))}</b></span>
            <span>Cobrado: <b>${money(cobradoRedes(r))}</b></span>
          </div>
          ${pendientes.length ? `<div class="detalle-item-sub">Meses pendientes: ${pendientes.map((m) => m.periodo).join(", ")}</div>` : ""}
          <div class="detalle-item-acciones">
            <button type="button" class="neu-btn small" data-editar-redes="${r.id}">✏️ Ver / editar cuenta</button>
          </div>
        </div>`;
        })
        .join("")}
    </div>`;
}

// ============================================================
// CABLEADO
// ============================================================
document.getElementById("buscadorClientes").addEventListener("input", () => {
  clienteSeleccionado = null;
  renderClientesGrid();
});
document.getElementById("btnVolverClientes").addEventListener("click", () => {
  clienteSeleccionado = null;
  renderClientesGrid();
});
