/* ══ Núcleo de umh3647: lógica pura, sin DOM. Se prueba en Node (tests/nucleo_test.cjs).
   Todo lo que la app afirma con números sale de aquí, no de la IA. Los casos son ficticios y los modelos, simplificaciones docentes. ══ */

/* PRNG reproducible (mulberry32): misma semilla → mismos datos, mismos ensayos, mismos retos */
function prng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const redondea = (x, d = 2) => { const f = 10 ** d; return Math.round(x * f) / f; };

/* ── 2. Descriptiva (cuantiles como el tipo 7 de R) ── */
const suma = a => a.reduce((x, y) => x + y, 0);
const media = a => a.length ? suma(a) / a.length : NaN;
function cuantil(a, p) { const b = a.slice().sort((x, y) => x - y), h = (b.length - 1) * p, i = Math.floor(h); return b[i] + (h - i) * ((i + 1 < b.length ? b[i + 1] : b[i]) - b[i]); }

/* ══ DOMINIO DE LA ASIGNATURA ══ */

/* lista de acciones: imprescindibles, olvidadas y contraproducentes */
function evaluaLista(nec, malas, marcadas) { return {nec, hechas: nec.filter(k => marcadas.includes(k)), olvidadas: nec.filter(k => !marcadas.includes(k)), malas: marcadas.filter(k => malas.includes(k))}; }

/* ── 3. Perfusiones: de μg/kg/min a mL/h ── */
const concUgMl = (mg, ml) => mg * 1000 / ml;
const mlHora = (dosis, peso, conc) => dosis * peso * 60 / conc;           // dosis en μg/kg/min; conc en μg/mL
const dosisDeMl = (mlh, peso, conc) => mlh * conc / (peso * 60);
const erroresPerfusion = (dosis, peso, conc) => ({sin60: dosis * peso / conc, sinPeso: dosis * 60 / conc, mg: dosis * peso * 60 / (conc / 1000)});  // olvidar ×60, olvidar el peso, confundir mg y μg

/* ── 4. Shock séptico: paquete de la primera hora (Levy et al., 2018) y guía de 2021 (Evans et al.) ── */
const S_BASE = ['lactato', 'hemocultivos', 'antibiotico'], S_MAL = ['esperar', 'almidon', 'dopamina'];
function accionesSepsis(c) {                                  // c = {hipo, lact4, fluidosYa, persiste, vasoPersistente}
  const nec = [...S_BASE];
  if ((c.hipo || c.lact4) && !c.fluidosYa) nec.push('fluidos');
  if (c.persiste) nec.push('vasopresor');
  if (c.vasoPersistente) nec.push('corticoide');
  return nec;
}
const evaluaSepsis = (c, marcadas) => evaluaLista(accionesSepsis(c), S_MAL, marcadas);
const volumenInicial = peso => 30 * peso;                     // mL de cristaloide en las primeras 3 h (sugerencia de la guía de 2021)

/* ── 5. Ensayo clínico: RAR, RR y NNT con sus intervalos (Wald para la diferencia de riesgos; Altman, 1998, para el NNT) ── */
function efectoEnsayo(eC, nC, eT, nT) {
  const rC = eC / nC, rT = eT / nT, rar = rC - rT, se = Math.sqrt(rC * (1 - rC) / nC + rT * (1 - rT) / nT), lo = rar - 1.96 * se, hi = rar + 1.96 * se;
  const rr = rT / rC, sl = eC > 0 && eT > 0 ? Math.sqrt(1 / eT - 1 / nT + 1 / eC - 1 / nC) : NaN;
  const ic = lo > 0 ? {tipo: 'beneficio', a: 1 / hi, b: 1 / lo} : hi < 0 ? {tipo: 'dano', a: -1 / lo, b: -1 / hi} : {tipo: 'incierto'};
  return {rC, rT, rar, rrr: rC ? rar / rC : 0, rr, rrLo: rr * Math.exp(-1.96 * sl), rrHi: rr * Math.exp(1.96 * sl), lo, hi, nnt: rar ? 1 / Math.abs(rar) : Infinity, ic};
}
const nntEntero = rar => Math.ceil(1 / Math.abs(rar) - 1e-9);   // el NNT se redondea hacia arriba (Cook y Sackett, 1995)
const leeIC = (lo, hi) => hi < 1 ? 'reduce' : lo > 1 ? 'aumenta' : 'incierto';

/* ── 6. Farmacovigilancia: razón de notificación proporcional y criterios de señal de Evans et al. (2001): PRR ≥ 2, χ² ≥ 4 y al menos 3 casos ──
   a = fármaco con la reacción, b = fármaco con otras reacciones, c = otros fármacos con la reacción, d = otros con otras. χ² con corrección de Yates. */
function prr(a, b, c, d) {
  const N = a + b + c + d, p = c ? (a / (a + b)) / (c / (c + d)) : Infinity, den = (a + b) * (c + d) * (a + c) * (b + d);
  const chi2 = den ? N * Math.pow(Math.max(0, Math.abs(a * d - b * c) - N / 2), 2) / den : 0;
  return {prr: p, chi2, ror: b * c ? (a * d) / (b * c) : Infinity, senal: p >= 2 && chi2 >= 4 && a >= 3};
}

/* ── 7. Farmacocinética: un compartimento, dosis intravenosas iguales cada τ horas; concentración relativa a la de una dosis ── */
const kel = th => Math.LN2 / th;
const acumulacion = (th, tau) => 1 / (1 - Math.exp(-kel(th) * tau));
const fraccionEquilibrio = n => 1 - Math.pow(0.5, n);         // tras n semividas
function curvaPK(th, tau, horas, carga = false, paso = 0.25) {
  const k = kel(th), R = acumulacion(th, tau), pts = [];
  for (let t = 0; t <= horas + 1e-9; t += paso) { let c = 0; const n = Math.floor(t / tau + 1e-9); for (let i = 0; i <= n; i++) c += Math.exp(-k * (t - i * tau)); if (carga) c += (R - 1) * Math.exp(-k * t); pts.push([t, c]); }
  return {pts, R, valle: R * Math.exp(-k * tau)};
}
const catDolor = v => v <= 0 ? 'sin' : v <= 3 ? 'leve' : v <= 6 ? 'moderado' : 'intenso';   // escala numérica 0-10, cortes habituales

/* ── 8. Farmacoeconomía: razón coste-efectividad incremental (RCEI) y plano coste-efectividad ── */
function planoCE(dC, dE) {
  if (dE === 0 && dC === 0) return 'igual';
  if (dE >= 0 && dC <= 0) return 'dominante';
  if (dE <= 0 && dC >= 0) return 'dominada';
  return dE > 0 ? 'mas' : 'menos';
}
function decisionCE(dC, dE, umbral) {
  const q = planoCE(dC, dE);
  if (q === 'dominante') return 'adoptar'; if (q === 'dominada' || q === 'igual') return 'rechazar';
  return q === 'mas' ? (dC / dE <= umbral ? 'adoptar' : 'rechazar') : (dC / dE >= umbral ? 'adoptar' : 'rechazar');   // en «menos», dC/dE es el ahorro por AVAC perdido
}

/* ── 10. Examen con las reglas de la guía: +1 acierto, −penal fallo, 0 en blanco; nota sobre 10 (mínimo 0) ── */
function notaExamen(oks, penal = 0.25) {                  // oks: true, false o null (en blanco)
  const bien = oks.filter(x => x === true).length, mal = oks.filter(x => x === false).length, puntos = bien - penal * mal;
  return {bien, mal, blanco: oks.length - bien - mal, puntos, nota: oks.length ? Math.max(0, puntos / oks.length * 10) : 0};
}

/* ── 11. Puntuación de los retos ──
   V/F: +1 acierto, −1 error, 0 sin responder. Opción múltiple con n opciones: +1, −1/(n−1), 0 (como los exámenes de opción múltiple con penalización).
   Emparejar: +1 / 0. «num» (respuesta numérica con tolerancia): +1 / 0. «pos»: +1 / 0. */
const nOpc = item => Array.isArray(item.opc) ? item.opc.length : item.opc && item.opc.es ? item.opc.es.length : 0;
function numOk(item, resp) {
  const v = typeof resp === 'number' ? resp : parseFloat(String(resp).replace(',', '.'));
  if (!isFinite(v)) return false;
  const tol = item.tolAbs !== undefined ? item.tolAbs : Math.abs(item.ok) * (item.tolRel !== undefined ? item.tolRel : 0.05);
  return Math.abs(v - item.ok) <= tol + 1e-9;
}
function puntuaItem(item, resp) {
  if (resp === null || resp === undefined || resp === '') return 0;
  if (item.tipo === 'vf') return resp === item.ok ? 1 : -1;
  if (item.tipo === 'om') return resp === item.ok ? 1 : -1 / (nOpc(item) - 1);
  if (item.tipo === 'emp') { const tot = item.pares.length, bien = item.pares.filter((p, i) => resp[i] === i).length; return bien === tot ? 1 : 0; }
  if (item.tipo === 'comp' || item.tipo === 'pos') return resp === item.ok ? 1 : 0;
  if (item.tipo === 'num') return numOk(item, resp) ? 1 : 0;
  return 0;
}
const esCorrecta = (item, resp) => puntuaItem(item, resp) === 1;

/* ── 12. Modelo de dominio por tema: BKT simplificado con olvido ──
   p = probabilidad de dominio. Acierto/fallo actualizan con deslizamiento (S) y adivinanza (G) del tipo de ítem; luego aprendizaje (T).
   Olvido: con el paso de los días p decae hacia el valor inicial (semivida de 14 días). */
const BKT = {p0: 0.2, T: 0.15, S: 0.1, semivida: 14};
const adivina = item => item.tipo === 'vf' ? 0.5 : item.tipo === 'om' ? 1 / nOpc(item) : item.tipo === 'pos' ? 1 / 8 : item.tipo === 'num' ? 0.02 : 0.1;
function bkt(p, ok, G) {
  const S = BKT.S, post = ok ? p * (1 - S) / (p * (1 - S) + (1 - p) * G) : p * S / (p * S + (1 - p) * (1 - G));
  return clamp(post + (1 - post) * BKT.T, 0.01, 0.99);
}
function conOlvido(p, dias) { if (!(dias > 0)) return p; const f = 0.5 ** (dias / BKT.semivida); return BKT.p0 + (p - BKT.p0) * f; }
/* dominio actual de cada tema a partir del historial de respuestas [{tema, ok, G, ts}] (ordenado por ts) */
function dominios(hist, temas, ahora = Date.now()) {
  const d = {}; temas.forEach(t => d[t] = {p: BKT.p0, n: 0, ultimo: 0});
  for (const h of hist) { const x = d[h.tema]; if (!x) continue; if (x.ultimo) x.p = conOlvido(x.p, (h.ts - x.ultimo) / 864e5); x.p = bkt(x.p, h.ok, h.G); x.n++; x.ultimo = h.ts; }
  for (const k in d) if (d[k].ultimo) d[k].p = conOlvido(d[k].p, (ahora - d[k].ultimo) / 864e5);
  return d;
}
/* siguiente misión: la del tema con menos dominio entre las no completadas; si todas están hechas, la de dominio más bajo (repaso espaciado).
   Devuelve el motivo para enseñárselo al estudiante. */
function siguienteMision(misiones, dom, hechas) {
  const pend = misiones.filter(m => !hechas.includes(m.id)), base = pend.length ? pend : misiones;
  const conP = base.map(m => ({m, p: Math.min(...m.temas.map(t => dom[t] ? dom[t].p : BKT.p0))})).sort((a, b) => a.p - b.p || misiones.indexOf(a.m) - misiones.indexOf(b.m));
  if (!conP.length) return null;
  return {id: conP[0].m.id, p: conP[0].p, motivo: pend.length ? 'pendiente_menor_dominio' : 'repaso_menor_dominio'};
}
/* reparto Leitner para el entrenador: caja 1..5, intervalos en días */
const LEITNER = [0, 1, 2, 4, 8, 16];
function cajaNueva(caja, ok) { return ok ? Math.min(5, (caja || 1) + 1) : 1; }
function tocaRepasar(c, ahora = Date.now()) { return !c || (ahora - c.ts) / 864e5 >= LEITNER[c.caja]; }

/* ── 13. Tutor: filtro de chivatazos. Se eliminan las frases que contengan la respuesta (término o cifra) ── */
const _n = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function filtraChivatazo(texto, prohibidos = [], numeros = []) {
  const frases = String(texto || '').split(/(?<=[.!?¿¡\n])\s+/);
  let quitadas = 0;
  const ok = frases.filter(f => {
    const nf = _n(f);
    const malT = prohibidos.some(p => p && _n(p).length > 2 && nf.includes(_n(p)));
    const malN = numeros.some(x => { const v = Number(x); if (!isFinite(v) || v === 0) return false; return (f.match(/\d+(?:[.,]\d+)?/g) || []).some(m => Math.abs(parseFloat(m.replace(',', '.')) - v) / Math.abs(v) < 0.02); });
    const malO = /\b(opci[oó]n|option|op[cç][aã]o)\s*[a-e1-5]\b|\b(la|the|a)\s+respuesta\s+(correcta\s+)?es\b|\bthe\s+(correct\s+)?answer\s+is\b|\ba\s+resposta\s+(correta\s+)?[eé]\b/i.test(f);
    if (malT || malN || malO) { quitadas++; return false; } return true;
  });
  return {texto: ok.join(' ').trim(), quitadas};
}

/* ── 14. Ganancia de aprendizaje normalizada (Hake): g = (post − pre) / (máx − pre) ── */
function gananciaNorm(pre, post, max) { if (max - pre <= 0) return null; return redondea((post - pre) / (max - pre), 2); }

if (typeof module !== 'undefined') module.exports = {prng, clamp, redondea, suma, media, cuantil, evaluaLista, concUgMl, mlHora, dosisDeMl, erroresPerfusion, S_BASE, S_MAL, accionesSepsis, evaluaSepsis, volumenInicial, efectoEnsayo, nntEntero, leeIC, prr, kel, acumulacion, fraccionEquilibrio, curvaPK, catDolor, planoCE, decisionCE, notaExamen, nOpc, numOk, puntuaItem, esCorrecta, BKT, adivina, bkt, conOlvido, dominios, siguienteMision, LEITNER, cajaNueva, tocaRepasar, filtraChivatazo, gananciaNorm};
