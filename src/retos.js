/* ══ Retos de los 6 laboratorios de umh3647: se GENERAN y se CORRIGEN por código (lógica pura, sin DOM; se prueba en Node: tests/retos_test.cjs).
   Un reto guarda DATOS, no frases: el enunciado es una referencia a LABS[lab].retos[plantilla] y sus huecos ({0}, {1}…) son números,
   textos {es,en,pt} o plantillas anidadas {t, a}. La interfaz lo traduce al pintar, en el idioma del momento.
   Misma semilla → mismo reto (el profesorado puede reproducir cualquier variante). ══ */

/* semilla a partir de un texto (FNV-1a de 32 bits) */
function hashStr(s) { let h = 0x811c9dc5; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
const elige = (r, a) => a[Math.floor(r() * a.length)];
function mezcla(a, r) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
/* opción múltiple: la correcta y los distractores, mezclados; devuelve {opc, ok} */
function om(r, buena, malas) { const o = mezcla([buena, ...malas], r); return {opc: o, ok: o.indexOf(buena)}; }
const entre = (r, a, b, paso = 1) => a + Math.floor(r() * (Math.floor((b - a) / paso) + 1)) * paso;

/* formato de números dentro de los retos: cadenas ya con la coma o el punto de cada idioma, para que la interfaz no redondee */
const fx = (x, d = 1) => { const s = Number(x).toFixed(d); return {es: s.replace('.', ','), en: s, pt: s.replace('.', ',')}; };
const nfr = (x, d = 1) => Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : fx(x, d);
const num2 = x => { const s = String(+Number(x).toPrecision(6)); return {es: s.replace('.', ','), en: s, pt: s.replace('.', ',')}; };

/* plantillas de post-test de cada laboratorio (la «pre» es el reto de predicción, siempre el primero) */
const PLANTILLAS = {vasoactivos: ['mlh', 'mlhOM', 'dosis', 'perfil', 'afirma'], sepsis: ['volumen', 'accion', 'afirma'], ensayo: ['nnt', 'ic', 'diseno', 'afirma'],
  observacional: ['prr', 'senal', 'diseno', 'sesgo', 'afirma'], dolor: ['eva', 'rass', 'equilibrio', 'afirma'], protocolo: ['icer', 'plano', 'agree', 'afirma']};
/* tema del programa que trabaja cada plantilla */
const _T = (lab, tema) => Object.fromEntries(['pre', ...PLANTILLAS[lab]].map(p => [p, tema]));
const TEMA_PL = {vasoactivos: _T('vasoactivos', 'V1'), sepsis: _T('sepsis', 'V2'), ensayo: _T('ensayo', 'D1'), observacional: _T('observacional', 'D2'), dolor: _T('dolor', 'U1'), protocolo: _T('protocolo', 'G1')};

const tpl = (t, ...a) => ({t, a});                        // plantilla anidada: se rellena al pintar
const VF = v => v ? LABS.meta.vf.v : LABS.meta.vf.f;
/* reto de clasificación a partir de un banco [{k, txt, …}] y un diccionario de categorías; n = número de opciones */
function deBanco(r, banco, cats, n = 4, por = null) {
  const x = elige(r, banco), otras = mezcla(Object.keys(cats).filter(k => k !== x.k), r).slice(0, n - 1);
  return {tipo: 'om', ...om(r, cats[x.k], otras.map(k => cats[k])), a: [x.txt], solA: [x.txt, cats[x.k], por ? x[por] : ''], clave: [cats[x.k]], data: {i: banco.indexOf(x), k: x.k}};
}
const deAfirma = (r, lista) => { const x = elige(r, lista); return {tipo: 'vf', ok: x.v, a: [x.txt], solA: [x.txt, VF(x.v), x.por], clave: [], data: {i: lista.indexOf(x)}}; };
const dePre = (r, ops) => ({tipo: 'om', ...om(r, ops[0], ops.slice(1)), solA: [ops[0]], clave: [ops[0]]});
const deCats = (r, cats, k) => ({tipo: 'om', ...om(r, cats[k], Object.keys(cats).filter(x => x !== k).map(x => cats[x]).slice(0, 3)), solA: [cats[k]], clave: [cats[k]]});
/* perfusión de un fármaco con un peso y una dosis de la rejilla del simulador (pesos múltiplos de 5, sin 60 para que los errores no coincidan) */
function casoPerfusion(r) {
  const F = LABS.vasoactivos.farmacos, k = elige(r, Object.keys(F)), f = F[k], peso = elige(r, [50, 55, 65, 70, 75, 80, 85, 90, 95, 100]);
  const pasos = Math.round((f.max - f.min) / f.paso), dosis = redondea(f.min + f.paso * entre(r, Math.round(pasos * 0.05), Math.round(pasos * 0.5)), 3), conc = concUgMl(f.mg, f.ml);
  return {k, f, peso, dosis, conc};
}

/* generadores: cada uno recibe el PRNG de su semilla y devuelve el reto como datos. Las reglas salen de src/nucleo.js.
   «clave» y «numeros» son lo que el tutor no puede decir. */
const GEN = {
  vasoactivos: {
    pre: r => dePre(r, LABS.vasoactivos.preOps),
    mlh: r => { const c = casoPerfusion(r), v = redondea(mlHora(c.dosis, c.peso, c.conc), 1);
      return {tipo: 'num', ok: v, tolAbs: redondea(Math.max(0.1, v * 0.01), 2), unidad: 'mL/h', a: [tpl(LABS.vasoactivos.ficha, c.f.t, c.f.mg, c.f.ml, c.peso, num2(c.dosis))], solA: [num2(c.dosis), c.peso, num2(c.conc), num2(v)], numeros: [v], data: {k: c.k, peso: c.peso, dosis: c.dosis}}; },
    mlhOM: r => { const c = casoPerfusion(r), e = erroresPerfusion(c.dosis, c.peso, c.conc), rd = x => redondea(x, x < 10 ? 2 : 1), U = {es: '{0} mL/h', en: '{0} mL/h', pt: '{0} mL/h'}, f = x => tpl(U, num2(rd(x))), v = mlHora(c.dosis, c.peso, c.conc);
      return {tipo: 'om', ...om(r, f(v), [f(e.sin60), f(e.sinPeso), f(e.mg)]), a: [tpl(LABS.vasoactivos.ficha, c.f.t, c.f.mg, c.f.ml, c.peso, num2(c.dosis))], solA: [num2(rd(v))], clave: [], numeros: [rd(v)], data: {k: c.k, peso: c.peso, dosis: c.dosis}}; },
    dosis: r => { const c = casoPerfusion(r), mlh = redondea(mlHora(c.dosis, c.peso, c.conc), 1), d = redondea(dosisDeMl(mlh, c.peso, c.conc), 3);
      return {tipo: 'num', ok: d, tolAbs: redondea(Math.max(0.002, d * 0.02), 4), unidad: 'μg/kg/min', a: [tpl(LABS.vasoactivos.fichaInv, c.f.t, c.f.mg, c.f.ml, c.peso, num2(mlh))], solA: [num2(mlh), num2(c.conc), c.peso, num2(d)], numeros: [d], data: {k: c.k, peso: c.peso, mlh}}; },
    perfil: r => { const F = LABS.vasoactivos.farmacos; return deBanco(r, LABS.vasoactivos.perfiles, Object.fromEntries(Object.keys(F).map(k => [k, F[k].t])), 3); },
    afirma: r => deAfirma(r, LABS.vasoactivos.afirma)
  },
  sepsis: {
    pre: r => dePre(r, LABS.sepsis.preOps),
    volumen: r => { const p = entre(r, 45, 110); return {tipo: 'num', ok: volumenInicial(p), tolAbs: 0, unidad: 'mL', a: [tpl(LABS.sepsis.volumen, p)], solA: [p, volumenInicial(p)], numeros: [volumenInicial(p)], data: {p}}; },
    accion: r => { const A = LABS.sepsis.acciones, cs = LABS.sepsis.casos.filter(x => accionesSepsis(x.c).length > S_BASE.length), x = elige(r, cs), k = elige(r, accionesSepsis(x.c).filter(y => !S_BASE.includes(y)));
      return {tipo: 'om', ...om(r, A[k], S_MAL.map(m => A[m])), a: [x.txt], solA: [A[k]], clave: [A[k]], data: {i: LABS.sepsis.casos.indexOf(x), k}}; },
    afirma: r => deAfirma(r, LABS.sepsis.afirma)
  },
  ensayo: {
    pre: r => dePre(r, LABS.ensayo.preOps),
    nnt: r => { const rC = entre(r, 10, 40), rT = entre(r, 2, rC - 2), n = nntEntero((rC - rT) / 100); return {tipo: 'num', ok: n, tolAbs: 0, unidad: '', a: [tpl(LABS.ensayo.nntTxt, rC, rT)], solA: [rC, rT, rC - rT, n], numeros: [n], data: {rC, rT}}; },
    ic: r => { const k = elige(r, ['reduce', 'aumenta', 'incierto']), u = (a, b) => redondea(a + (b - a) * r(), 2);
      let lo, hi; if (k === 'reduce') { hi = u(0.6, 0.95); lo = redondea(hi - u(0.1, 0.4), 2); } else if (k === 'aumenta') { lo = u(1.05, 1.4); hi = redondea(lo + u(0.2, 0.8), 2); } else { lo = u(0.55, 0.95); hi = u(1.05, 1.6); }
      const rr = redondea(Math.sqrt(lo * hi), 2), I = LABS.ensayo.ic;
      return {tipo: 'om', ...om(r, I[k], Object.keys(I).filter(x => x !== k).map(x => I[x])), a: [tpl(LABS.ensayo.rrTxt, num2(rr), num2(lo), num2(hi))], solA: [I[k]], clave: [I[k]], data: {k, lo, hi}}; },
    diseno: r => deBanco(r, LABS.ensayo.disenoCasos, LABS.ensayo.diseno),
    afirma: r => deAfirma(r, LABS.ensayo.afirma)
  },
  observacional: {
    pre: r => dePre(r, LABS.observacional.preOps),
    prr: r => { const a = entre(r, 3, 30), b = entre(r, 50, 500), c = entre(r, 20, 400), d = entre(r, 50, 500) * 100, v = redondea(prr(a, b, c, d).prr, 2);
      return {tipo: 'num', ok: v, tolAbs: redondea(Math.max(0.02, v * 0.01), 3), unidad: '', a: [tpl(LABS.observacional.tabla, a, b, c, d)], solA: [a, a + b, c, c + d, num2(v)], numeros: [v], data: {a, b, c, d}}; },
    senal: r => { const p = redondea(1 + 5 * r(), 1), chi = redondea(1 + 29 * r(), 1), n = entre(r, 1, 20), ok = p >= 2 && chi >= 4 && n >= 3;
      return {tipo: 'vf', ok, a: [tpl(LABS.observacional.senalTxt, num2(p), num2(chi), n)], solA: [VF(ok)], clave: [], data: {p, chi, n}}; },
    diseno: r => deBanco(r, LABS.observacional.disenoCasos, LABS.observacional.disenos),
    sesgo: r => deBanco(r, LABS.observacional.sesgoCasos, LABS.observacional.sesgos),
    afirma: r => deAfirma(r, LABS.observacional.afirma)
  },
  dolor: {
    pre: r => dePre(r, LABS.dolor.preOps),
    eva: r => { const v = entre(r, 0, 10), k = catDolor(v); return {...deCats(r, LABS.dolor.categorias, k), a: [tpl(LABS.dolor.evaTxt, v)], data: {v, k}}; },
    rass: r => deBanco(r, LABS.dolor.rassCasos, LABS.dolor.rass),
    equilibrio: r => { const n = entre(r, 1, 6), v = redondea(fraccionEquilibrio(n) * 100, 1); return {tipo: 'num', ok: v, tolAbs: 0.15, unidad: '%', a: [tpl(LABS.dolor.eqTxt, n)], solA: [n, num2(v)], numeros: [v], data: {n}}; },
    afirma: r => deAfirma(r, LABS.dolor.afirma)
  },
  protocolo: {
    pre: r => dePre(r, LABS.protocolo.preOps),
    icer: r => { const dC = entre(r, 2, 40) * 500, dE = entre(r, 1, 10) * 0.05, v = Math.round(dC / dE); return {tipo: 'num', ok: v, tolAbs: 1, unidad: '€/AVAC', a: [tpl(LABS.protocolo.icerTxt, dC, num2(redondea(dE, 2)))], solA: [dC, num2(redondea(dE, 2)), v], numeros: [v], data: {dC, dE}}; },
    plano: r => { const q = elige(r, ['dominante', 'dominada', 'mas', 'menos']), m = entre(r, 1, 20) * 500, e = redondea(entre(r, 1, 10) * 0.05, 2), sC = q === 'dominada' || q === 'mas' ? 1 : -1, sE = q === 'dominante' || q === 'mas' ? 1 : -1, Q = LABS.protocolo.cuadrantes;
      return {tipo: 'om', ...om(r, Q[q], ['dominante', 'dominada', 'mas', 'menos'].filter(x => x !== q).map(x => Q[x])), a: [tpl(LABS.protocolo.planoTxt, sC * m, num2(sE * e))], solA: [Q[q]], clave: [Q[q]], data: {dC: sC * m, dE: sE * e, q}}; },
    agree: r => deBanco(r, LABS.protocolo.agreeCasos, LABS.protocolo.agree),
    afirma: r => deAfirma(r, LABS.protocolo.afirma)
  }
};

/* ── Simulacro con el formato de la guía: n preguntas de 4 opciones, todas distintas y repartidas entre los temas ── */
const PL_EXAMEN = () => Object.keys(PLANTILLAS).flatMap(l => PLANTILLAS[l].map(p => [l, p])).filter(([l, p]) => { const g = nuevoReto(l, p, 1); return g.tipo === 'om' && g.opc.length === 4; });
function generaExamen(seed, n = 40) {
  const r = prng(seed), pls = PL_EXAMEN(), labs = [...new Set(pls.map(x => x[0]))], vistos = new Set(), out = []; let i = 0, fallos = 0;
  while (out.length < n && fallos < 4000) {
    const l = labs[i % labs.length], mias = pls.filter(x => x[0] === l), [, p] = elige(r, mias), q = nuevoReto(l, p, Math.floor(r() * 4294967295)), k = l + p + JSON.stringify(q.a) + (q.a.length ? '' : JSON.stringify(q.opc[q.ok]));
    if (vistos.has(k)) { fallos++; if (fallos % 25 === 0) i++; continue; } vistos.add(k); out.push({lab: l, pl: p, seed: q.seed}); i++;
  }
  return mezcla(out, r);
}

/* reto completo a partir de laboratorio, plantilla y semilla */
function nuevoReto(lab, pl, seed) {
  const s = seed >>> 0, g = GEN[lab][pl](prng(s), s);
  return {id: `${lab}.${pl}#${s}`, lab, pl, seed: s, pre: pl === 'pre', tema: g.tema || TEMA_PL[lab][pl], tipo: g.tipo, a: g.a || [], opc: g.opc, ok: g.ok,
    tolAbs: g.tolAbs, tolRel: g.tolRel, unidad: g.unidad || '', pares: g.pares, orden: g.orden, pistaA: g.pistaA || g.a || [], solA: g.solA || g.a || [],
    clave: g.clave || [], numeros: g.numeros || [], data: g.data || {}};
}
/* corrección: el código decide; devuelve si es correcta y la puntuación con la penalización del programa (para el simulacro) */
function corrige(reto, resp) { const p = puntuaItem(reto, resp); return {ok: p === 1, p}; }

/* siguiente plantilla dentro de un laboratorio: primero las que tocan repaso (Leitner), luego la caja más baja y la más antigua;
   nunca la misma dos veces seguidas (práctica intercalada). Devuelve también el motivo, para enseñarlo. */
function eligePlantilla(lab, cajas, ultima, ahora = Date.now()) {
  const pls = PLANTILLAS[lab], est = pls.map((pl, i) => { const c = cajas[lab + '.' + pl]; return {pl, i, nueva: !c, toca: tocaRepasar(c, ahora), caja: c ? c.caja : 0, ts: c ? c.ts : 0}; });
  const cand = est.filter(e => e.pl !== ultima || pls.length === 1);
  cand.sort((a, b) => (b.toca - a.toca) || (a.caja - b.caja) || (a.ts - b.ts) || (a.i - b.i));
  const e = cand[0]; return {pl: e.pl, motivo: e.nueva ? 'nueva' : e.toca ? 'toca_repaso' : 'menor_caja'};
}
/* repasos pendientes en todos los laboratorios (plantillas ya vistas a las que les toca según su caja) */
const pendientesRepaso = (cajas, ahora = Date.now()) => Object.keys(cajas).filter(k => tocaRepasar(cajas[k], ahora)).sort((a, b) => cajas[a].caja - cajas[b].caja || cajas[a].ts - cajas[b].ts);

/* pre/post por laboratorio: pre = reto de predicción; post = primeros 3 retos de práctica. Solo cuentan los laboratorios con los dos. */
function prePost(labs) {
  const pares = Object.keys(labs || {}).map(k => labs[k]).filter(l => l && l.pre && l.post && l.post.length).map(l => ({pre: l.pre.ok ? 1 : 0, post: media(l.post.slice(0, 3).map(x => x.ok ? 1 : 0))}));
  if (!pares.length) return {n: 0, pre: null, post: null, g: null};
  const pre = media(pares.map(x => x.pre)), post = media(pares.map(x => x.post));
  return {n: pares.length, pre: redondea(pre * 100, 0), post: redondea(post * 100, 0), g: gananciaNorm(pre * 100, post * 100, 100)};
}

/* ── registro exportado y panel del profesorado ── */
const ESQUEMA = 'umh3647-registro';
const DICCIONARIO = [
  ['esquema', 'texto', 'Siempre «umh3647-registro»'], ['version', 'entero', 'Versión del formato'], ['app', 'texto', 'Identificador de la app (umh3647)'],
  ['pid', 'texto', 'Seudónimo aleatorio creado en el navegador; no identifica a la persona'], ['dia', 'fecha', 'Día de la exportación (AAAA-MM-DD), sin hora'], ['idioma', 'texto', 'Idioma de la interfaz (es, en, pt)'],
  ['eventos[].t', 'entero', 'Segundos desde el primer evento registrado'], ['eventos[].v', 'texto', 'Tipo: respuesta, pista, solucion, tutor, explicacion, experimento, examen'],
  ['eventos[].lab', 'texto', 'Laboratorio (vasoactivos, sepsis, ensayo, observacional, dolor, protocolo)'], ['eventos[].pl', 'texto', 'Plantilla del reto (pre = predicción)'],
  ['eventos[].tema', 'texto', 'Tema del programa (V1–V2, D1–D2, U1, G1)'], ['eventos[].ok', 'lógico', 'Respuesta correcta (solo en «respuesta»)'], ['eventos[].pre', 'lógico', 'Es el reto de predicción (pre-test)'],
  ['eventos[].ms', 'entero', 'Milisegundos desde que se mostró el reto hasta la respuesta'], ['eventos[].pistas', 'entero', 'Pistas vistas antes de responder'],
  ['eventos[].conf', 'entero', 'Confianza declarada en la predicción (1 = poca, 3 = mucha)'], ['eventos[].conceptos', 'entero', 'Conceptos clave detectados en la explicación (no se exporta el texto salvo que la persona lo marque)'],
  ['eventos[].texto', 'texto', 'Solo si la persona lo autoriza: texto de su explicación'], ['eventos[].nota', 'número', 'Nota del simulacro sobre 10 (solo en «examen»)'], ['eventos[].n', 'entero', 'Preguntas del simulacro'], ['resumen.pre', 'número', '% de acierto en las predicciones (laboratorios con pre y post)'],
  ['resumen.post', 'número', '% de acierto en los 3 primeros retos de práctica de esos laboratorios'], ['resumen.g', 'número', 'Ganancia normalizada de Hake: (post − pre) / (100 − pre)'],
  ['resumen.dominio', 'objeto', 'Probabilidad de dominio (BKT con olvido) por tema al exportar']
];
function validaRegistro(j) { return !!(j && j.esquema === ESQUEMA && Array.isArray(j.eventos) && typeof j.pid === 'string'); }
const pearson = (x, y) => { const n = x.length; if (n < 3) return null; const mx = media(x), my = media(y); let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; } return sx && sy ? redondea(sxy / Math.sqrt(sx * sy), 2) : null; };
/* agrega los registros de varios estudiantes: dificultad (p) y discriminación (correlación ítem-resto) por plantilla, dominio por tema y propuestas */
function agrega(regs) {
  const ok = regs.filter(validaRegistro), por = {}, est = [];
  ok.forEach(j => { const resp = j.eventos.filter(e => e.v === 'respuesta'), m = {}; resp.forEach(e => { const k = e.lab + '.' + e.pl; (m[k] = m[k] || []).push(e.ok ? 1 : 0); }); est.push({m, todos: resp.map(e => e.ok ? 1 : 0)}); });
  const claves = [...new Set(est.flatMap(e => Object.keys(e.m)))].sort();
  claves.forEach(k => {
    const con = est.filter(e => e.m[k]), it = con.map(e => media(e.m[k])), resto = con.map(e => { const o = Object.keys(e.m).filter(x => x !== k).flatMap(x => e.m[x]); return o.length ? media(o) : null; });
    const v = it.map((x, i) => [x, resto[i]]).filter(x => x[1] !== null);
    por[k] = {n: con.length, intentos: con.reduce((s, e) => s + e.m[k].length, 0), p: con.length ? redondea(media(it), 2) : null, disc: pearson(v.map(x => x[0]), v.map(x => x[1]))};
  });
  const res = ok.map(j => j.resumen || {}), num = a => a.filter(x => typeof x === 'number');
  const dom = {}; ok.forEach(j => Object.entries((j.resumen || {}).dominio || {}).forEach(([t, p]) => (dom[t] = dom[t] || []).push(p)));
  const domM = {}; Object.keys(dom).sort().forEach(t => domM[t] = redondea(media(dom[t]), 2));
  const propuestas = [];
  Object.entries(por).forEach(([k, x]) => {
    if (x.n >= 3 && x.p !== null && x.p < 0.3) propuestas.push({tipo: 'dificil', k, v: x.p});
    if (x.n >= 5 && x.p !== null && x.p > 0.95) propuestas.push({tipo: 'facil', k, v: x.p});
    if (x.n >= 5 && x.disc !== null && x.disc < 0.1) propuestas.push({tipo: 'discrimina', k, v: x.disc});
  });
  Object.entries(domM).forEach(([t, p]) => { if (dom[t].length >= 3 && p < 0.4) propuestas.push({tipo: 'tema', k: t, v: p}); });
  const pre = num(res.map(x => x.pre)), post = num(res.map(x => x.post)), g = num(res.map(x => x.g));
  return {n: ok.length, descartados: regs.length - ok.length, pre: pre.length ? redondea(media(pre), 1) : null, post: post.length ? redondea(media(post), 1) : null,
    g: g.length ? redondea(media(g), 2) : null, nG: g.length, items: por, dominio: domM, propuestas};
}

/* ¿un labs.json cargado por el profesorado tiene la misma forma que el original? (mismas claves y textos en los tres idiomas) */
function validaLabs(nuevo, base = LABS) {
  const errores = [];
  const recorre = (a, b, ruta) => {
    if (errores.length > 20) return;
    if (b && typeof b === 'object' && !Array.isArray(b) && 'es' in b && typeof b.es === 'string') {
      ['es', 'en', 'pt'].forEach(l => { if (!a || typeof a[l] !== 'string' || !a[l].trim()) errores.push(ruta + '.' + l); });
      const hu = s => [...new Set(String(s).match(/\{\d+\}/g) || [])].sort().join();
      if (a && ['es', 'en', 'pt'].some(l => typeof a[l] === 'string' && a[l].trim() && hu(a[l]) !== hu(b.es))) errores.push(ruta + ' {n}'); return;
    }
    if (Array.isArray(b)) { if (!Array.isArray(a) || a.length !== b.length) { errores.push(ruta + '[]'); return; } b.forEach((x, i) => recorre(a[i], x, ruta + '[' + i + ']')); return; }
    if (b && typeof b === 'object') { if (!a || typeof a !== 'object') { errores.push(ruta); return; } Object.keys(b).forEach(k => recorre(a[k], b[k], ruta ? ruta + '.' + k : k)); return; }
    if (typeof a !== typeof b) errores.push(ruta);
  };
  recorre(nuevo, base, ''); return errores;
}

if (typeof module !== 'undefined') module.exports = {hashStr, mezcla, om, casoPerfusion, generaExamen, PL_EXAMEN, PLANTILLAS, TEMA_PL, GEN, nuevoReto, corrige, eligePlantilla, pendientesRepaso, prePost, ESQUEMA, DICCIONARIO, validaRegistro, agrega, validaLabs, pearson};
