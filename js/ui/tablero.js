// Los tres talleres (arreglos, camisas y sublimación) se ven y se manejan
// igual: columnas configurables, tarjetas que se arrastran, filtro de deuda y
// buscador. Por eso hay un solo renderizador y cada área solo aporta lo suyo:
// qué dato destaca en la tarjeta y qué etiquetas le pone.
import {
  state,
  colorFase,
  totalPedido,
  totalUnidades,
  saldoPendiente,
  estaPagado,
  fechaFaseActual,
  datoPrincipalArreglo,
  datoPrincipalCamisa,
  datoPrincipalSublimacion,
  OCASION_LABEL,
  ENTREGA_LABEL,
  TECNICA_CAMISA_LABEL,
} from "../state.js";
import {
  money,
  fmtNum,
  escapeHtml,
  fechaLegible,
  haceDias,
  ajustarAltoTablero,
  compararPorEntrega,
  datoDestacadoHtml,
} from "../utils.js";
import { TABLAS, actualizarFase, eliminarPedido } from "../api.js";
import { render } from "../render.js";
import { abrirModalAbono } from "../modales/abono.js";
import { abrirEditar } from "../modales/pedidos.js";

// Lo propio de cada área: dónde se pinta, qué se busca y qué chips lleva la
// tarjeta encima del dinero.
const AREAS = {
  arreglos: {
    contenedor: "boardArreglos",
    buscador: "buscadorArreglos",
    filtro: "filtroPagoArreglos",
    unidad: "piezas",
    dato: datoPrincipalArreglo,
    chips: (p) => [
      OCASION_LABEL[p.ocasion] || "",
      p.entregaTipo === "delivery" ? ENTREGA_LABEL.delivery : "",
    ].filter(Boolean),
  },
  camisas: {
    contenedor: "boardCamisas",
    buscador: "buscadorCamisas",
    filtro: "filtroPagoCamisas",
    unidad: "camisas",
    dato: datoPrincipalCamisa,
    chips: (p) => [TECNICA_CAMISA_LABEL[p.tecnica] || ""].filter(Boolean),
  },
  sublimacion: {
    contenedor: "boardSublimacion",
    buscador: "buscadorSublimacion",
    filtro: "filtroPagoSublimacion",
    unidad: "piezas",
    dato: datoPrincipalSublimacion,
    chips: () => [],
  },
};

// Filtros vivos de cada tablero (se conservan al cambiar de pestaña).
const filtros = {
  arreglos: { texto: "", pago: "todos" },
  camisas: { texto: "", pago: "todos" },
  sublimacion: { texto: "", pago: "todos" },
};

export function renderTablero(cual) {
  const area = AREAS[cual];
  const board = document.getElementById(area.contenedor);
  if (!board) return;
  board.innerHTML = "";

  const fases = state[TABLAS[cual].fasesKey];
  const idsConocidos = new Set(fases.map((f) => f.id));
  const f = filtros[cual];
  const texto = f.texto.trim().toLowerCase();

  const visibles = state[TABLAS[cual].stateKey]
    .filter((p) => !texto || p.cliente.nombre.toLowerCase().includes(texto))
    .filter((p) => {
      if (f.pago === "debe") return !estaPagado(p);
      if (f.pago === "pagado") return estaPagado(p);
      return true;
    });

  fases.forEach((fase, colIdx) => {
    // Los pedidos con una columna desconocida (renombrada o borrada a mano)
    // caen en la primera: así nunca desaparece nada de la vista.
    const enFase = visibles
      .filter((p) => p.estado === fase.id || (colIdx === 0 && !idsConocidos.has(p.estado)))
      .sort(compararPorEntrega);
    const unidadesFase = enFase.reduce((s, p) => s + totalUnidades(p), 0);

    const col = document.createElement("div");
    col.className = "column";
    habilitarSoltar(cual, col, fase.id);

    const header = document.createElement("div");
    header.className = "column-header";
    header.innerHTML = `
      <span class="column-title"><span class="dot" style="background:${fase.color}"></span>${escapeHtml(fase.nombre)}</span>
      <span class="column-counts"><span><b>${enFase.length}</b> ped.</span><span><b>${fmtNum(unidadesFase)}</b> u.</span></span>
    `;
    col.appendChild(header);

    const cardsWrap = document.createElement("div");
    cardsWrap.className = "cards";
    if (enFase.length === 0) {
      cardsWrap.innerHTML = `<div class="empty-col">Sin pedidos</div>`;
    } else {
      enFase.forEach((p) => cardsWrap.appendChild(renderCard(cual, p)));
    }
    col.appendChild(cardsWrap);
    board.appendChild(col);
  });

  ajustarAltoTablero(board);
}

function habilitarSoltar(cual, col, faseId) {
  col.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    col.classList.add("drop-activo");
  });
  col.addEventListener("dragleave", (e) => {
    if (!col.contains(e.relatedTarget)) col.classList.remove("drop-activo");
  });
  col.addEventListener("drop", async (e) => {
    e.preventDefault();
    col.classList.remove("drop-activo");
    const id = e.dataTransfer.getData("text/plain");
    const p = state[TABLAS[cual].stateKey].find((x) => x.id === id);
    if (!p || p.estado === faseId) return;
    await actualizarFase(cual, id, faseId);
    render();
  });
}

function renderCard(cual, p) {
  const area = AREAS[cual];
  const card = document.createElement("div");
  card.className = "card";
  card.style.borderLeftColor = colorFase(cual, p.estado);
  card.draggable = true;
  card.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", p.id);
    e.dataTransfer.effectAllowed = "move";
    card.classList.add("arrastrando");
  });
  card.addEventListener("dragend", () => card.classList.remove("arrastrando"));

  const fases = state[TABLAS[cual].fasesKey];
  const total = totalPedido(p);
  const saldo = saldoPendiente(p);
  const pagado = estaPagado(p);
  let idx = fases.findIndex((x) => x.id === p.estado);
  if (idx < 0) idx = 0;
  const puedeAvanzar = idx < fases.length - 1;
  const puedeRetroceder = idx > 0;
  const chips = area.chips(p);

  card.innerHTML = `
    <div class="card-top">
      <div>
        <div class="card-cliente">${escapeHtml(p.cliente.nombre)}</div>
        ${p.cliente.telefono ? `<div class="card-tel">📞 ${escapeHtml(p.cliente.telefono)}</div>` : ""}
      </div>
      <span class="badge ${pagado ? "pagado" : "debe"}">${pagado ? "✔ Pagado" : "⚠️ Debe " + money(saldo)}</span>
    </div>
    ${datoDestacadoHtml(area.dato(p))}
    ${chips.length ? `<div class="card-chips">${chips.map((c) => `<span class="badge">${escapeHtml(c)}</span>`).join("")}</div>` : ""}
    ${p.descripcion ? `<div class="card-desc">${escapeHtml(p.descripcion)}</div>` : ""}
    <div class="card-mid">
      <span>💵 <b>${money(total)}</b></span>
      ${p.fechaEntrega ? `<span>📅 <b>${fechaLegible(p.fechaEntrega)}</b></span>` : ""}
    </div>
    <div class="card-fecha">${fechaLegible(fechaFaseActual(p))} · ${haceDias(fechaFaseActual(p))}</div>
    <div class="card-actions">
      <button class="neu-btn icon" data-action="retroceder" title="Retroceder columna" ${!puedeRetroceder ? "disabled" : ""}>◀</button>
      <button class="neu-btn icon" data-action="avanzar" title="Avanzar columna" ${!puedeAvanzar ? "disabled" : ""}>▶</button>
      <button class="neu-btn icon" data-action="abonar" title="Registrar abono" ${pagado ? "disabled" : ""}>💰</button>
      <button class="neu-btn icon" data-action="editar" title="Editar">✏️</button>
      <button class="neu-btn icon danger" data-action="eliminar" title="Eliminar">🗑️</button>
    </div>
  `;

  card.querySelector('[data-action="retroceder"]').addEventListener("click", () => moverFase(cual, p.id, -1));
  card.querySelector('[data-action="avanzar"]').addEventListener("click", () => moverFase(cual, p.id, 1));
  card.querySelector('[data-action="abonar"]').addEventListener("click", () => abrirModalAbono(TABLAS[cual].entidad, p.id));
  card.querySelector('[data-action="editar"]').addEventListener("click", () => abrirEditar(cual, p.id));
  card.querySelector('[data-action="eliminar"]').addEventListener("click", () => confirmarEliminar(cual, p.id));

  return card;
}

async function moverFase(cual, id, dir) {
  const p = state[TABLAS[cual].stateKey].find((x) => x.id === id);
  if (!p) return;
  const fases = state[TABLAS[cual].fasesKey];
  let idx = fases.findIndex((f) => f.id === p.estado);
  if (idx < 0) idx = 0;
  const destino = idx + dir;
  if (destino < 0 || destino >= fases.length) return;
  await actualizarFase(cual, id, fases[destino].id);
  render();
}

async function confirmarEliminar(cual, id) {
  const p = state[TABLAS[cual].stateKey].find((x) => x.id === id);
  if (!p) return;
  if (!confirm(`¿Eliminar el pedido de "${p.cliente.nombre}"? Esta acción no se puede deshacer.`)) return;
  await eliminarPedido(cual, id);
  render();
}

// ============================================================
// BUSCADOR Y FILTRO DE CADA TABLERO
// ============================================================
Object.entries(AREAS).forEach(([cual, area]) => {
  const buscador = document.getElementById(area.buscador);
  if (buscador) {
    buscador.addEventListener("input", (e) => {
      filtros[cual].texto = e.target.value;
      renderTablero(cual);
    });
  }
  const grupo = document.getElementById(area.filtro);
  if (grupo) {
    grupo.addEventListener("click", (e) => {
      const btn = e.target.closest(".filtro-pago-btn");
      if (!btn) return;
      filtros[cual].pago = btn.dataset.filtro;
      grupo.querySelectorAll(".filtro-pago-btn").forEach((b) => b.classList.toggle("active", b.dataset.filtro === filtros[cual].pago));
      renderTablero(cual);
    });
  }
});
