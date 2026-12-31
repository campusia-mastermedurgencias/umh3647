# umh3647 · Farmacología clínica

Seis laboratorios interactivos y un simulacro de examen para la asignatura 3647 del Máster Universitario en Medicina de Urgencias-Emergencias (UMH). Un solo fichero (`index.html`) que funciona en el navegador, sin cuenta y sin clave de IA. En español, inglés y portugués.

**Usar la app:** https://campusia-mastermedurgencias.github.io/umh3647/

> **Para aprender, no para prescribir.** Los casos son ficticios, las diluciones son ejemplos y los modelos, simplificaciones docentes. No sirve para decidir sobre pacientes reales ni debe contener datos de pacientes. Es una iniciativa de innovación docente, no una web oficial del máster.

## Qué hace

Cada laboratorio sigue el mismo ciclo: **predice**, **experimenta**, **explica** y **practica** con retos que genera y corrige el código.

| Laboratorio | Simulador | Fuente |
|---|---|---|
| Perfusión de vasoactivos | De μg/kg/min a mL/h, con el perfil de receptores de noradrenalina, adrenalina y dobutamina | Surviving Sepsis 2021 (Evans et al.) |
| Shock séptico: la primera hora | Cuatro pacientes de gravedad creciente; acciones imprescindibles y contraproducentes | Levy et al. (2018); Surviving Sepsis 2021 |
| Leer un ensayo clínico | Riesgos y tamaño de los grupos: RAR, RRR, NNT y sus intervalos | Cook y Sackett (1995); Altman (1998) |
| Farmacovigilancia | Tabla de notificaciones: PRR, χ² y criterios de señal | Evans et al. (2001) |
| Farmacocinética, dolor y sedación | Dosis repetidas, acumulación, equilibrio y dosis de carga; escalas numérica y RASS | Atkinson (bibliografía de la guía); Sessler et al. (2002) |
| Protocolos y coste-efectividad | Plano coste-efectividad con umbral; AGREE II y GRADE | Vallejo-Torres et al. (2018); Brouwers et al. (2010); Guyatt et al. (2008) |

El **simulacro** sigue las reglas de la guía: preguntas de cuatro opciones con una sola válida, −0,25 por fallo y 0 en blanco. La guía no fija el número de preguntas; la app usa 30. El examen pesa el 60 % de la nota y la evaluación continua, el 40 %. No es el examen oficial ni usa sus preguntas.

## Contenido y revisión

La guía de la UMH (curso 2026-27) no publica resultados de aprendizaje. La app usa como tales, copiadas literalmente, las dos primeras frases de su objetivo y dos de sus competencias (6140 y 6158). **Temas, casos, diluciones, retos, pistas y textos son propuestas pendientes de revisión por el profesorado.** El panel del profesorado permite descargar `labs.json`, corregirlo y volver a cargarlo.

## IA y privacidad

La IA es opcional. Con la clave del estudiante se activa un tutor socrático inspirado en Kestin et al. (2025, doi:10.1038/s41598-025-97652-6); el código elimina las frases que revelan la respuesta. Todo se guarda en el navegador. Solo con el tutor sale hacia el proveedor el reto y lo que se escribe, con los datos personales enmascarados y tras un aviso.

## Límites

- Las diluciones y los rangos de los deslizadores son ejemplos docentes, no pautas. Mandan el protocolo del servicio y la ficha técnica.
- La farmacocinética usa un modelo de un compartimento con dosis intravenosas; la actividad sobre receptores se muestra en cruces.
- El umbral de coste-efectividad (25.000 €/AVAC) es docente, del orden del estimado para el SNS.
- No se ha probado con estudiantes ni con claves de IA reales.

## Desarrollo

```bash
python3 build.py
node tests/nucleo_test.cjs && node tests/retos_test.cjs
python3 tests/smoke_test.py      # necesita Playwright; axe-core opcional
```

## Autoría

- Fernando Borrás Rocher ([0000-0002-5519-4573](https://orcid.org/0000-0002-5519-4573)), Universidad Miguel Hernández de Elche
- Pedro Zapater Hernández ([0000-0001-7927-858X](https://orcid.org/0000-0001-7927-858X)), Universidad Miguel Hernández de Elche
- Cecilia Magdalena Egoavil Rojas ([0000-0003-0166-4901](https://orcid.org/0000-0003-0166-4901)), Universidad Miguel Hernández de Elche
- Ana Carolina Londoño Ramírez ([0000-0002-3702-3789](https://orcid.org/0000-0002-3702-3789)), Universidad Miguel Hernández de Elche
- Isidro Aguado Sempere ([0000-0003-4625-122X](https://orcid.org/0000-0003-4625-122X)), Universidad Miguel Hernández de Elche (profesorado externo)

## Investigación

La app no produce por sí sola evidencia publicable. Para publicar resultados hacen falta la aprobación del OEP de la UMH, consentimiento informado y, idealmente, un prerregistro en OSF.

## Licencia

MIT. Véase `LICENSE`.
