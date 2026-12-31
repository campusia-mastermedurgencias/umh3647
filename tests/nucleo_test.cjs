/* Pruebas del núcleo contra valores conocidos:  node tests/nucleo_test.cjs */
const N = require('../src/nucleo.js'); let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? '✓' : '✕', m); };
const cerca = (a, b, t = 1e-6) => Math.abs(a - b) <= t;
/* perfusiones: 0,1 μg/kg/min, 70 kg, 4 mg en 250 mL (16 μg/mL) → 26,25 mL/h */
ok(N.concUgMl(4, 250) === 16 && cerca(N.mlHora(0.1, 70, 16), 26.25) && cerca(N.dosisDeMl(26.25, 70, 16), 0.1), 'perfusión: 26,25 mL/h y la cuenta inversa');
const e = N.erroresPerfusion(0.1, 70, 16); ok(cerca(e.sin60, 0.4375) && cerca(e.sinPeso, 0.375) && cerca(e.mg, 26250), 'errores típicos: sin ×60, sin peso y mg por μg');
ok(cerca(N.mlHora(5, 80, 1000), 24), 'dobutamina 5 μg/kg/min, 80 kg, 1 mg/mL: 24 mL/h');
/* shock séptico */
ok(N.accionesSepsis({}).join() === 'lactato,hemocultivos,antibiotico', 'sepsis sin hipotensión: lactato, cultivos y antibiótico');
ok(N.accionesSepsis({hipo: true}).includes('fluidos') && N.accionesSepsis({lact4: true}).includes('fluidos') && !N.accionesSepsis({hipo: true, fluidosYa: true}).includes('fluidos'), 'fluidos por hipotensión o lactato ≥ 4, salvo si ya se dieron');
ok(N.accionesSepsis({hipo: true, persiste: true, vasoPersistente: true}).join() === 'lactato,hemocultivos,antibiotico,fluidos,vasopresor,corticoide', 'escalada: vasopresor y corticoide');
const S = N.evaluaSepsis({hipo: true}, ['lactato', 'almidon']); ok(S.olvidadas.join() === 'hemocultivos,antibiotico,fluidos' && S.malas.join() === 'almidon', 'olvidadas y contraproducentes');
ok(N.volumenInicial(70) === 2100, '30 mL/kg × 70 kg = 2100 mL');
/* ensayo: 10 % frente a 5 %, 200 por grupo */
const E = N.efectoEnsayo(20, 200, 10, 200);
ok(cerca(E.rar, 0.05) && cerca(E.rrr, 0.5) && cerca(E.rr, 0.5) && cerca(E.nnt, 20) && E.ic.tipo === 'incierto', 'RAR 5 %, RRR 50 %, NNT 20; con 200 por grupo el IC incluye el cero');
const E2 = N.efectoEnsayo(200, 2000, 100, 2000); ok(E2.ic.tipo === 'beneficio' && E2.ic.a < 20 && E2.ic.b > 20 && E2.rrHi < 1, 'con 2000 por grupo hay beneficio y el IC del NNT rodea 20');
ok(N.efectoEnsayo(10, 200, 30, 200).ic.tipo === 'dano' || N.efectoEnsayo(10, 200, 30, 200).hi < 0, 'perjuicio cuando el tratado tiene más eventos');
ok(N.nntEntero(0.05) === 20 && N.nntEntero(0.03) === 34 && N.nntEntero(-0.25) === 4, 'NNT redondeado hacia arriba');
ok(N.leeIC(0.6, 0.9) === 'reduce' && N.leeIC(1.1, 1.5) === 'aumenta' && N.leeIC(0.8, 1.2) === 'incierto', 'lectura del IC del RR');
/* farmacovigilancia: ejemplo calculado a mano */
const P = N.prr(10, 190, 50, 9750); ok(cerca(P.prr, 9.8, 1e-9) && P.senal && cerca(P.ror, 10.2631578947, 1e-6), 'PRR = (10/200)/(50/9800) = 9,8 y señal');
ok(!N.prr(2, 20, 50, 9750).senal && !N.prr(10, 190, 2000, 7800).senal, 'sin señal con menos de 3 casos o PRR < 2');
/* farmacocinética */
ok(cerca(N.acumulacion(8, 8), 2) && cerca(N.fraccionEquilibrio(4), 0.9375) && cerca(N.fraccionEquilibrio(5), 0.96875), 'acumulación ×2 si τ = semivida; 94 % y 97 % tras 4 y 5 semividas');
const C = N.curvaPK(8, 8, 200, false, 0.5), C2 = N.curvaPK(8, 8, 200, true, 0.5); ok(cerca(C.pts[C.pts.length - 1][1], 2, 0.01) && cerca(C2.pts[0][1], 2) && cerca(C2.pts[16][1], 2, 1e-9), 'la curva tiende al pico de equilibrio; con carga arranca en él');
ok(N.catDolor(0) === 'sin' && N.catDolor(3) === 'leve' && N.catDolor(4) === 'moderado' && N.catDolor(7) === 'intenso', 'cortes de la escala numérica');
/* farmacoeconomía */
ok(N.planoCE(-100, 0.1) === 'dominante' && N.planoCE(100, -0.1) === 'dominada' && N.planoCE(100, 0.1) === 'mas' && N.planoCE(-100, -0.1) === 'menos', 'cuadrantes del plano');
ok(N.decisionCE(2000, 0.1, 25000) === 'adoptar' && N.decisionCE(5000, 0.1, 25000) === 'rechazar' && N.decisionCE(-3000, -0.1, 25000) === 'adoptar' && N.decisionCE(-1000, -0.1, 25000) === 'rechazar', 'decisión con umbral de 25 000 €/AVAC');
/* comunes */
ok(Math.abs(N.notaExamen([true, true, false, null]).nota - 10 * 1.75 / 4) < 1e-9, 'nota del simulacro: +1, −0,25 y 0');
const ev = N.bkt(0.2, true, 0.25); ok(ev > 0.2 && N.bkt(0.2, false, 0.25) < ev && N.conOlvido(0.9, 14) < 0.9, 'dominio: sube al acertar y baja con el tiempo');
const fi = N.filtraChivatazo('Piensa en la fórmula. La respuesta es 26,25 mL/h. ¿Qué harías tú?', ['26,25 mL/h']); ok(fi.quitadas === 1 && !/26,25/.test(fi.texto), 'el filtro quita la frase que revela la respuesta');
console.log(f ? f + ' FALLOS' : 'Todo correcto'); process.exit(f ? 1 : 0);
