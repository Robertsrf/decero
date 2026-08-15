// Cálculos de metas: períodos (semanas / meses), lo producido en cada uno y la
// comparación contra la meta que estaba vigente. Lo usan el panel 🎯 Metas y la
// sección 🏁 Historial de metas.
import {
  state,
  faseFinal,
  totalUnidades,
  totalPedido,
  tieneAlgunaMeta,
  TIPOS_ENTREGABLE,
} from "./state.js";
import { guardarSnapshotMetas } from "./api.js";
import { redondear2 } from "./utils.js";

export const SEMANAS_HISTORIAL = 8;
export const MESES_HISTORIAL = 6;

const MESES_LARGOS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// ============================================================
// PERÍODOS (la semana empieza el lunes)
// ============================================================
export function inicioSemana(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
export function sumarDias(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
export function inicioMes(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
export function claveSemana(d) {
  const s = inicioSemana(d);
  return `${s.getFullYear()}-${String(s.getMonth() + 1).padStart(2, "0")}-${String(s.getDate()).padStart(2, "0")}`;
}
export function claveMes(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function dm(x) {
  return `${String(x.getDate()).padStart(2, "0")}/${String(x.getMonth() + 1).padStart(2, "0")}`;
}

// ============================================================
// LO ENTREGADO EN UN RANGO [desde, hasta)
//
// "Entregado" = la tarjeta llegó a la última columna de su tablero dentro del
// rango. Los meses de redes se cuentan por el primer día del mes al que
// pertenecen (por eso el contenido de redes solo se mide por mes, no por semana).
// ============================================================
export function totalesEntre(desde, hasta) {
  const totales = { arreglos: 0, camisas: 0, piezas: 0, redes: 0, ingresos: 0 };
  const dentro = (iso) => {
    if (!iso) return false;
    const f = new Date(iso);
    return f >= desde && f < hasta;
  };

  const contarTablero = (cual, lista, clave) => {
    const final = faseFinal(cual);
    lista.forEach((p) => {
      if (p.estado !== final || !dentro(p.fechaEstado)) return;
      totales[clave] += totalUnidades(p);
      totales.ingresos += totalPedido(p);
    });
  };
  contarTablero("arreglos", state.arreglos, "arreglos");
  contarTablero("camisas", state.camisas, "camisas");
  contarTablero("sublimacion", state.sublimacion, "piezas");

  state.mensualidades.forEach((m) => {
    const [a, mes] = String(m.periodo || "").split("-").map(Number);
    if (!a || !mes) return;
    const primerDia = new Date(a, mes - 1, 1);
    if (primerDia < desde || primerDia >= hasta) return;
    TIPOS_ENTREGABLE.forEach((k) => (totales.redes += Number((m.entregado || {})[k]) || 0));
    if (m.pagado) totales.ingresos += Number(m.monto || 0);
  });

  totales.ingresos = redondear2(totales.ingresos);
  return totales;
}

// Lo entregado en la semana y el mes en curso.
export function calcularProgreso() {
  const hoy = new Date();
  const iniSem = inicioSemana(hoy);
  const iniMes = inicioMes(hoy);
  return {
    semana: totalesEntre(iniSem, sumarDias(iniSem, 7)),
    mes: totalesEntre(iniMes, new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1)),
  };
}

// ============================================================
// MÉTRICAS (una fila por cosa que se mide)
//
// `soloMes` marca lo que no tiene sentido medir por semana: el contenido de
// redes se factura y se entrega por mes completo, así que una meta semanal ahí
// no significaría nada.
// ============================================================
export const METRICAS = [
  { clave: "arreglos", label: "🎁 Arreglos y regalos", unidad: "piezas" },
  { clave: "camisas", label: "👕 Camisas", unidad: "camisas" },
  { clave: "piezas", label: "☕ Piezas sublimadas", unidad: "piezas" },
  { clave: "redes", label: "📱 Contenido de redes", unidad: "piezas", soloMes: true },
  { clave: "ingresos", label: "💵 Ingresos", unidad: "$", dinero: true },
];

export function metricaPorClave(clave) {
  return METRICAS.find((m) => m.clave === clave) || null;
}

// Todas las métricas de un período (incluidas las que tienen meta 0).
export function metricasDe(metas, periodo, totales) {
  return METRICAS.map((m) => {
    const soloMes = m.soloMes && periodo === "semana";
    return {
      clave: m.clave,
      label: m.label,
      unidad: m.unidad,
      dinero: !!m.dinero,
      meta: soloMes ? 0 : (metas[m.clave] && metas[m.clave][periodo]) || 0,
      actual: totales[m.clave] || 0,
    };
  });
}

// Solo las que tienen una meta puesta (son las que se muestran).
export function metricasConMeta(metas, periodo, totales) {
  return metricasDe(metas, periodo, totales).filter((it) => it.meta > 0);
}

// ============================================================
// PERÍODOS YA CERRADOS
// ============================================================
export function snapshotDe(periodo, clave) {
  return state.metasHistorial.find((h) => h.periodo === periodo && h.clave === clave) || null;
}

// Los n períodos cerrados, del más reciente al más antiguo, ya resueltos: qué
// meta regía, qué se produjo y cuántas metas se cumplieron.
export function periodosCerrados(periodo, n) {
  const hoy = new Date();
  const filas = [];
  for (let i = 1; i <= n; i++) {
    let ini, fin, clave, titulo, tituloCorto;
    if (periodo === "semana") {
      ini = sumarDias(inicioSemana(hoy), -7 * i);
      fin = sumarDias(ini, 7);
      clave = claveSemana(ini);
      titulo = `${dm(ini)} – ${dm(sumarDias(ini, 6))}`;
      tituloCorto = dm(ini);
    } else {
      ini = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
      fin = new Date(ini.getFullYear(), ini.getMonth() + 1, 1);
      clave = claveMes(ini);
      titulo = `${MESES_LARGOS[ini.getMonth()]} ${ini.getFullYear()}`;
      tituloCorto = `${MESES_CORTOS[ini.getMonth()]} ${String(ini.getFullYear()).slice(2)}`;
    }
    const snap = snapshotDe(periodo, clave);
    const metas = snap ? snap.metas : state.metas;
    const items = metricasConMeta(metas, periodo, totalesEntre(ini, fin));
    const cumplidas = items.filter((it) => it.actual >= it.meta).length;
    filas.push({
      periodo,
      clave,
      ini,
      fin,
      titulo,
      tituloCorto,
      congelada: !!snap, // false = se está comparando contra la meta de hoy
      items,
      cumplidas,
      total: items.length,
      // % de avance promedio (cada métrica tope 100%)
      promedio: items.length
        ? items.reduce((s, it) => s + Math.min(100, (it.actual / it.meta) * 100), 0) / items.length
        : 0,
      produjoAlgo: items.some((it) => it.actual > 0),
    });
  }
  return filas;
}

// Congela las metas vigentes en los períodos cerrados que aún no tienen
// registro, para que cambiarlas hoy no reescriba el pasado.
export async function guardarPeriodosCerrados() {
  if (!tieneAlgunaMeta(state.metas)) return false;
  const pendientes = [
    ...periodosCerrados("semana", SEMANAS_HISTORIAL),
    ...periodosCerrados("mes", MESES_HISTORIAL),
  ].filter((f) => !f.congelada);
  if (!pendientes.length) return false;
  for (const f of pendientes) {
    // Si el primero falla (sin permiso o sin la tabla), no se insiste.
    if (!(await guardarSnapshotMetas(f.periodo, f.clave, state.metas))) return false;
  }
  return true;
}
