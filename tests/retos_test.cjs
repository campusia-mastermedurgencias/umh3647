/* Pruebas de los retos, del simulacro y del panel:  node tests/retos_test.cjs */
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = ['curriculum.js', 'labs.js', 'nucleo.js', 'retos.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n;\n');
const ctx = vm.createContext({module: {exports: {}}, Math, Number, String, JSON, Object, Array, Set, Date, isFinite, Infinity, NaN, parseFloat, Error, console});
vm.runInContext(src + '\n;globalThis.X = {LABS, MISIONES, TEMAS, RA, CURSO, REFS, PLANTILLAS, TEMA_PL, nuevoReto, corrige, generaExamen, PL_EXAMEN, notaExamen, casoPerfusion, mlHora, erroresPerfusion, accionesSepsis, S_BASE, prr, planoCE, catDolor, prng, validaLabs, agrega, prePost, ESQUEMA};', ctx);
const X = ctx.X; let fallos = 0; const ok = (c, m) => { if (!c) fallos++; console.log(c ? '✓' : '✕', m); };
const rt = (x, l) => x === null || x === undefined ? '' : typeof x === 'number' ? String(x) : typeof x === 'string' ? x : Array.isArray(x) ? x.map(y => rt(y, l)).join(' · ') : x.t ? fill(x.t[l], x.a, l) : x[l] !== undefined ? x[l] : JSON.stringify(x);
const fill = (s, a, l) => String(s).replace(/\{(\d+)\}/g, (m, i) => a && a[+i] !== undefined ? rt(a[+i], l) : m);
const labs = Object.keys(X.PLANTILLAS), temas = new Set(X.TEMAS.map(t => t.id)), P = [], N = 300; let total = 0;
ok(labs.length === 6 && labs.every(l => X.MISIONES.some(m => m.id === l)), 'seis laboratorios, uno por misión');
for (const lab of labs) {
  ok(JSON.stringify(Object.keys(X.LABS[lab].retos).sort()) === JSON.stringify(['pre', ...X.PLANTILLAS[lab]].sort()), lab + ': cada plantilla tiene textos y viceversa');
  for (const pl of ['pre', ...X.PLANTILLAS[lab]]) for (let s = 1; s <= N; s++) {
    total++; const r = X.nuevoReto(lab, pl, s * 7919), T = X.LABS[lab].retos[pl], q = m => P.push(`${lab}.${pl}#${s} ${m}`);
    if (JSON.stringify(r) !== JSON.stringify(X.nuevoReto(lab, pl, s * 7919))) q('no determinista');
    if (!temas.has(r.tema) || !X.MISIONES.find(m => m.id === lab).temas.includes(r.tema)) q('tema ' + r.tema);
    for (const l of ['es', 'en', 'pt']) for (const tx of [fill(T.enun[l], r.a, l), fill(T.sol[l], r.solA, l), ...T.pistas.map(p => fill(p[l], r.pistaA, l)), ...(r.opc || []).map(o => rt(o, l))]) if (!tx || /\{\d\}|undefined|NaN|\[object/.test(tx)) q(l + ' hueco: ' + tx);
    if (r.tipo === 'om') { if (new Set(r.opc.map(o => rt(o, 'es'))).size !== r.opc.length) q('opciones repetidas'); if (r.opc.length < 3) q('pocas opciones'); if (!X.corrige(r, r.ok).ok) q('correcta no pasa'); r.opc.forEach((_o, i) => { if (i !== r.ok && X.corrige(r, i).ok) q('mala pasa'); }); }
    else if (r.tipo === 'vf') { if (!X.corrige(r, r.ok).ok || X.corrige(r, !r.ok).ok) q('vf'); }
    else if (!isFinite(r.ok) || !X.corrige(r, String(r.ok).replace('.', ',')).ok || X.corrige(r, r.ok * 1.2 + 3).ok) q('num ' + r.ok);
  }
}
ok(!P.length, `${total} retos generados: deterministas, sin huecos en 3 idiomas, la correcta pasa y las demás no`); P.slice(0, 12).forEach(x => console.log('   ', x));
/* la posición de la correcta no delata la respuesta */
const pos = [0, 0, 0, 0]; for (let s = 1; s < 800; s++) pos[X.nuevoReto('ensayo', 'diseno', s * 31).ok]++; ok(Math.min(...pos) > 140, 'la correcta se reparte entre las cuatro posiciones: ' + pos);
/* reglas de dominio frente a los retos generados */
let malP = 0; for (let s = 1; s < 3000; s++) { const c = X.casoPerfusion(X.prng(s)), e = X.erroresPerfusion(c.dosis, c.peso, c.conc), v = X.mlHora(c.dosis, c.peso, c.conc), xs = [v, e.sin60, e.sinPeso, e.mg].map(x => x < 10 ? Math.round(x * 100) / 100 : Math.round(x * 10) / 10); if (new Set(xs).size !== 4 || c.dosis < c.f.min || c.dosis > c.f.max) malP++; }
ok(!malP, '3000 perfusiones: dosis dentro del rango y las cuatro opciones distintas');
let malQ = 0; for (let s = 1; s < 2000; s++) { const r = X.nuevoReto('protocolo', 'plano', s), d = r.data; if (X.planoCE(d.dC, d.dE) !== d.q) malQ++; const v = X.nuevoReto('dolor', 'eva', s).data; if (X.catDolor(v.v) !== v.k) malQ++; } ok(!malQ, 'plano coste-efectividad y escala de dolor: el reto coincide con la regla');
let malS = 0; for (let s = 1; s < 2000; s++) { const r = X.nuevoReto('observacional', 'senal', s), d = r.data; if ((d.p >= 2 && d.chi >= 4 && d.n >= 3) !== r.ok) malS++; } ok(!malS, 'criterios de señal: el reto coincide con la regla');
ok(X.LABS.sepsis.casos.filter(c => X.accionesSepsis(c.c).length > X.S_BASE.length).length >= 3 && X.accionesSepsis(X.LABS.sepsis.casos[3].c).includes('corticoide'), 'casos de sepsis de gravedad creciente');
/* examen */
let malEx = 0; for (let s = 1; s <= 40; s++) { const e = X.generaExamen(s * 101, 30), q = e.map(x => X.nuevoReto(x.lab, x.pl, x.seed)), k = new Set(q.map(x => x.lab + x.pl + JSON.stringify(x.a) + (x.a.length ? '' : rt(x.opc[x.ok], 'es')))); if (e.length !== 30 || k.size !== 30 || q.some(x => x.opc.length !== 4) || new Set(q.map(x => x.lab)).size !== 6) malEx++; }
ok(!malEx, '40 simulacros: 30 preguntas distintas, de 4 opciones y de los 6 laboratorios'); 
ok(X.notaExamen(Array(30).fill(true)).nota === 10 && X.notaExamen([...Array(15).fill(true), ...Array(15).fill(false)]).nota === 3.75 && X.notaExamen(Array(30).fill(false)).nota === 0, 'nota con −0,25 por fallo');
/* panel */
ok(X.validaLabs(JSON.parse(JSON.stringify(X.LABS))).length === 0, 'labs.json original válido'); const roto = JSON.parse(JSON.stringify(X.LABS)); roto.protocolo.retos.plano.enun.en = 'x'; ok(X.validaLabs(roto).length > 0, 'labs.json sin huecos se rechaza');
const reg = {esquema: X.ESQUEMA, pid: 'a', eventos: [{v: 'respuesta', lab: 'vasoactivos', pl: 'pre', ok: true}], resumen: {pre: 50, post: 80, g: 0.6, dominio: {V1: 0.5}}}; const A = X.agrega([reg, reg, {x: 1}]); ok(A.n === 2 && A.descartados === 1 && A.post === 80, 'agregación de registros');
ok(X.RA.length === 4 && X.TEMAS.every(t => t.ra.every(x => X.RA.some(r => r.id === x))), 'temas enlazados a los RA de la guía');
console.log(fallos ? fallos + ' FALLOS' : 'Todo correcto'); process.exit(fallos ? 1 : 0);
