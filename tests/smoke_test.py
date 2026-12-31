"""Prueba de la interfaz de umh3647 con Chromium e IA simulada:  AXE=/ruta/axe.min.js python3 tests/smoke_test.py [carpeta_capturas]"""
import asyncio, json, os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from forja_test import Harness
ROOT = pathlib.Path(__file__).resolve().parent.parent; CAP = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
AXE = pathlib.Path(os.environ.get('AXE', '/tmp/ax/node_modules/axe-core/axe.min.js')); LABS = ['vasoactivos', 'sepsis', 'ensayo', 'observacional', 'dolor', 'protocolo']; ok = True
def check(n, c, x=''):
    global ok; ok &= bool(c); print('✓' if c else '✕', n, x if not c else '')
FUGA = ''
EXPL = {'vasoactivos': 'Hay que multiplicar la dosis por el peso y por 60 minutos y dividir por la concentración; la noradrenalina actúa sobre receptores alfa.', 'sepsis': 'Primero hemocultivos y el antibiótico en la primera hora; 30 ml/kg de cristaloide si hay hipotensión y después vasopresor si persiste.', 'ensayo': 'La reducción absoluta es la diferencia de riesgos; el NNT es su inverso y el intervalo de confianza puede incluir el cero.', 'observacional': 'La proporción de notificaciones no demuestra causa: es una hipótesis y hay sesgos como la confusión por indicación.', 'dolor': 'Con la semivida se llega al equilibrio en 4 o 5 semividas; la dosis de carga llega antes y un intervalo corto acumula más.', 'protocolo': 'Se divide la diferencia de coste incremental entre los AVAC de calidad ganados y se compara con el umbral; si es dominante se adopta.'}
async def reply(prov, system, user, info): return ('t', 'Piensa en qué protege cada elemento del diseño. ' + FUGA + ' ¿Qué harías primero?')
async def axe(p, donde):
    await p.wait_for_timeout(600)                                         # fin de la transición de entrada
    if not AXE.exists(): return print('  (sin axe-core: accesibilidad no comprobada)')
    if not await p.evaluate("typeof axe!=='undefined'"): await p.evaluate(AXE.read_text())
    v = await p.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.slice(0,3).map(n=>n.target.join(' ')+' '+(n.any[0]?.message||'')).join(' | ')))")
    check('accesibilidad AA: ' + donde, not v, '\n     ' + '\n     '.join(v))
async def main():
    global FUGA
    async with Harness(ROOT/'index.html', reply) as h:
        p = h.page; cap = lambda n: h.shot(str(CAP/(n + '.png'))) if CAP else asyncio.sleep(0)
        if CAP: CAP.mkdir(parents=True, exist_ok=True)
        check('CSP bloquea otros orígenes', await h.csp_bloquea()); check('español por defecto', await p.evaluate('LANG') == 'es'); check('no faltan traducciones', await h.faltan_traducciones() == [], str(await h.faltan_traducciones()))
        check('cinco autores con ORCID', await p.locator('.fa-autor').count() == 5 and await p.locator('.fa-autor .fa-orcid').count() == 5); await cap('inicio'); await axe(p, 'inicio')
        await h.ctx.set_offline(True)                                   # todo lo que sigue, sin red
        for i, l in enumerate(LABS):
            await p.evaluate(f"go(hubDe('{l}'))"); check(f'{l}: simulador bloqueado hasta predecir', await p.locator(f'#sim-{l} .fa-velo').count() == 1)
            await p.locator(f'#reto-{l} [data-r]').first.click(); await p.click(f'#reto-{l} [data-conf="2"]'); await p.click(f'#reto-{l} [data-act=predice]')
            S = f'#sim-{l} '
            if l == 'vasoactivos':
                check('vasoactivos: 0,1 μg/kg/min y 70 kg dan 26,3 mL/h', '26,3 mL/h' in await p.inner_text('#vOut'))
                await p.click(S + '[data-fv=dobutamina]'); check('vasoactivos: la dobutamina es inotropa', 'inotropo' in await p.inner_text('#vOut'))
            elif l == 'sepsis':
                for k in ('lactato', 'hemocultivos', 'antibiotico', 'almidon'): await p.check(S + f'[data-a={k}]')
                await p.click('#sOk'); tx = await p.inner_text('#sOut'); check('sepsis: 3/3 imprescindibles y el almidón, contraproducente', '3/3' in tx and 'almidones' in tx, tx)
                await p.click('#sNew'); await p.click('#sOk'); check('sepsis: con hipotensión pide 30 mL/kg × 80 kg = 2400 mL', '2400' in await p.inner_text('#sOut'))
            elif l == 'ensayo':
                check('ensayo: con 200 por grupo no es concluyente', 'incluye el cero' in await p.inner_text(S + '.fa-via-fin'))
                await p.evaluate("(()=>{const i=document.querySelector('#sim-ensayo [data-k=n]');i.value=5000;i.dispatchEvent(new Event('input'))})()"); check('ensayo: con 5000 por grupo se evita un evento', 'Se evita un evento' in await p.inner_text(S + '.fa-via-fin'))
            elif l == 'observacional':
                check('farmacovigilancia: 4 casos y PRR ≈ 4 dan señal', 'Hay señal' in await p.inner_text(S + '.fa-via-fin'))
                await p.evaluate("(()=>{const i=document.querySelector('#sim-observacional [data-k=a]');i.value=2;i.dispatchEvent(new Event('input'))})()"); check('farmacovigilancia: con 2 casos no hay señal', 'No hay señal' in await p.inner_text(S + '.fa-via-fin'))
            elif l == 'dolor':
                check('farmacocinética: τ = semivida acumula ×2', '× 2' in await p.inner_text('#kOut'))
                await p.click(S + '[data-k=carga][data-v="1"]'); check('farmacocinética: la dosis de carga no cambia la semivida', 'semivida no cambia' in await p.inner_text('#kOut'))
            elif l == 'protocolo':
                check('coste-efectividad: 30 000 €/AVAC no cumple el umbral', 'No conviene' in await p.inner_text('#cOut'))
                await p.evaluate("(()=>{const i=document.querySelector('#sim-protocolo [data-k=dC]');i.value=2000;i.dispatchEvent(new Event('input'))})()"); check('coste-efectividad: 20 000 €/AVAC sí lo cumple', 'Conviene incorporarlo' in await p.inner_text('#cOut'))
            await cap(f'lab{i+1}_{l}'); await axe(p, l + ' (simulador)')
            await p.click(f'#reto-{l} [data-act=comprobado]'); await p.fill(f'#expl-{l}', EXPL.get(l, 'Porque hay riesgo inmediato y cada minuto de tiempo cuenta, el sistema y los recursos deben ajustarse.')); await p.click(f'#reto-{l} [data-act=guardaExpl]')
            check(f'{l}: detecta conceptos', await p.locator(f'#exc-{l} .fa-chip.ok').count() >= 1); await p.click(f'#reto-{l} [data-act=aPractica]')
            for k in range(6):                                          # acierta seis retos
                tipo, sol = await p.evaluate(f"[lab('{l}').cur.reto.tipo, lab('{l}').cur.reto.ok]")
                if tipo == 'num': await p.fill(f'#num-{l}', str(sol).replace('.', ','))
                else: await p.click(f'#reto-{l} [data-r="{str(sol).lower()}"]')
                await p.click(f'#reto-{l} [data-act=responde]')
                if not await p.locator(f'#reto-{l} .fa-fb.ok').count(): check(f'{l}: reto {k} aceptado', False)
                if k < 5: await p.click(f'#reto-{l} [data-act=siguiente]')
            await axe(p, l + ' (práctica)')
        check('36 retos acertados y laboratorios completados', await p.evaluate('hechas().length') == 6)
        # examen
        await p.evaluate('go(HEX)'); await p.click('#exIni'); await cap('examen'); await axe(p, 'examen')
        for i in range(30):
            okk = await p.evaluate("preguntaEx(S.examen.qs[S.examen.resp.length]).ok")
            if i < 15: await p.click(f'[data-ex="{okk}"]'); await p.click('#exOk')
            elif i < 23: await p.click(f'[data-ex="{(okk+1)%4}"]'); await p.click('#exOk')
            else: await p.click('#exBl')
            if i == 10: await p.wait_for_timeout(500); await p.reload(); await p.wait_for_timeout(500); await p.evaluate('go(HEX)'); check('el examen continúa tras recargar', await p.evaluate('S.examen.resp.length') == 11)
        check('nota: 15 bien, 8 mal, 7 en blanco = 4,33', '4,33' in await p.inner_text('#exNota'), await p.inner_text('#exNota')); await cap('nota'); await axe(p, 'nota')
        for n, i in (('ruta', 1), ('progreso', 2), ('profesorado', 'HPROF')): await p.evaluate(f'go({i})'); await cap(n); await axe(p, n)
        await h.ctx.set_offline(False)
        # tutor: la IA intenta revelar la respuesta
        await p.evaluate("localStorage.setItem('ia_openai_key','sk-test');localStorage.setItem(APP+'_prov','openai');const L0=lab('ensayo');L0.cur={reto:nuevoReto('ensayo','diseno',77),motivo:'nueva',shown:Date.now(),pistas:0,resp:null,res:null};go(hubDe('ensayo'))")
        FUGA = 'La respuesta es ' + await p.evaluate("okTxt(lab('ensayo').cur.reto)") + '.'
        await p.fill('#tin-ensayo', 'No sé, mi correo es ana@umh.es'); await p.click('#tutor-ensayo [data-tut=envia]'); await p.wait_for_selector('#mEnvio.on'); await p.check('#envioOk'); await p.click('#envioSi'); await h.esp("S.tutor.ensayo&&S.tutor.ensayo.msgs.length===2")
        tx = await p.inner_text('#tmsgs-ensayo'); check('el código quita la frase que revela la respuesta', 'La respuesta es' not in tx and 'cada elemento del diseño' in tx, tx); check('el correo sale enmascarado', 'ana@umh.es' not in h.seen[-1]['user']); check('el tutor tiene prohibido orientar casos reales', 'paciente real' in h.seen[-1]['system'])
        # idiomas: todas las pantallas
        for l in ('en', 'pt', 'es'):
            await h.idioma(l); mal = []
            for i in range(await p.evaluate('HPROF') + 1):
                await p.evaluate(f'go({i})'); tx = await p.evaluate("document.querySelector('.screen.on').innerText")
                if 'undefined' in tx or '[object' in tx or 'NaN' in tx or '∞' in tx: mal.append(i)
                if l == 'en' and any(w in tx for w in (' paciente', 'Laboratorio', 'Siguiente', ' fármaco', 'Dosis ', 'Elige')): mal.append((i, [w for w in (' paciente', 'Laboratorio', 'Siguiente', ' fármaco', 'Dosis ', 'Elige') if w in tx]))
            check(f'todas las pantallas en {l}', not mal, str(mal)); check(f'sin huecos de traducción ({l})', await h.faltan_traducciones() == [])
        await h.idioma('en'); await p.evaluate("go(hubDe('protocolo'))"); await cap('en_protocolo'); await h.idioma('es')
        # móvil
        await p.set_viewport_size({'width': 375, 'height': 800}); mal = []
        for i in range(await p.evaluate('HPROF') + 1):
            await p.evaluate(f'go({i})'); w = await p.evaluate('document.documentElement.scrollWidth')
            if w > 376: mal.append((i, w))
            if i in (0, 3, 4, 7): await cap(f'movil_{i}')
        check('sin desborde en móvil (375 px)', not mal, str(mal))
        await p.evaluate("S.labs={};guarda();go(0)"); await p.click('#btnEjemplo'); await p.wait_for_timeout(500); check('ejemplo de demostración', await p.evaluate('MODO_DEMO'))
        check('sin errores de página', not h.errors, str(h.errors[:5]))
        cdp = await h.ctx.new_cdp_session(p); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4}); await p.reload(); t = await p.evaluate("performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd"); check(f'gama baja (CPU ×4): lista en {t/1000:.1f} s', t < 3000)
    print('TODO CORRECTO' if ok else 'HAY FALLOS'); sys.exit(0 if ok else 1)
asyncio.run(main())
