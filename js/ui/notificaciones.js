// 🔔 Campana: entregas que se vienen (o que ya se pasaron) y cortes de mes de
// los clientes de redes que todavía no se han cobrado.
import { notificacionesEntrega } from "../state.js";
import { escapeHtml, fechaLegible, money } from "../utils.js";

const btn = document.getElementById("btnNotificaciones");
const badge = document.getElementById("notifBadge");
const dropdown = document.getElementById("notifDropdown");

function textoDias(dias) {
  if (dias < 0) return { txt: `Vencido hace ${Math.abs(dias)} día${Math.abs(dias) === 1 ? "" : "s"}`, clase: "vencido" };
  if (dias === 0) return { txt: "¡Hoy!", clase: "hoy" };
  if (dias === 1) return { txt: "Mañana", clase: "hoy" };
  return { txt: `En ${dias} días`, clase: "pronto" };
}

// Los tipos coinciden con los nombres de las pestañas, así que se navega directo.
function irASeccion(tipo) {
  const btnTab = document.querySelector(`.tab-btn[data-tab="${tipo}"]`);
  if (btnTab) btnTab.click();
  dropdown.classList.remove("visible");
}

export function refrescarNotificaciones() {
  const items = notificacionesEntrega();

  if (!items.length) {
    badge.style.display = "none";
    dropdown.innerHTML = `<div class="notif-titulo">🔔 Pendientes próximos</div><div class="notif-vacio">No hay entregas ni cobros próximos ni vencidos. 🎉</div>`;
    return;
  }

  badge.style.display = "";
  badge.textContent = items.length;

  dropdown.innerHTML =
    `<div class="notif-titulo">🔔 Pendientes próximos (${items.length})</div>` +
    items
      .map((it, idx) => {
        const d = textoDias(it.dias);
        return `<div class="notif-item" data-idx="${idx}">
          <span class="ic">${it.icono}</span>
          <div class="info">
            <div class="cli">${escapeHtml(it.cliente)}</div>
            <div class="sub">${escapeHtml(it.seccion)} · ${fechaLegible(it.fechaEntrega)}${it.saldo > 0 ? " · " + money(it.saldo) : ""}</div>
          </div>
          <span class="dias ${d.clase}">${d.txt}</span>
        </div>`;
      })
      .join("");

  dropdown.querySelectorAll(".notif-item").forEach((el) => {
    const it = items[Number(el.dataset.idx)];
    el.addEventListener("click", () => irASeccion(it.tipo));
  });
}

btn.addEventListener("click", (e) => {
  e.stopPropagation();
  dropdown.classList.toggle("visible");
});
document.addEventListener("click", (e) => {
  if (!dropdown.contains(e.target) && e.target !== btn) dropdown.classList.remove("visible");
});
