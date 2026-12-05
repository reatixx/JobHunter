# JobHunter

**Mi asistente de búsqueda de empleo en España, con agentes de IA.**

**[▶ Probar la demo](https://reatixx.github.io/JobHunter/)** (datos ficticios, sin instalar nada) · [English](README.en.md)

Buscar trabajo en España me llevaba horas: revisar varios portales, descartar ofertas que piden inglés C1
o coche propio, adaptar el CV y escribir una carta para cada una. JobHunter automatiza la parte repetitiva
y me deja solo lo que requiere decisión humana: revisar y enviar.

![Panel](docs/screenshots/dashboard.jpg)

## Qué hace

**1. Busca ofertas** en varias fuentes sin duplicados:
LinkedIn (vista pública), InfoJobs (API oficial), Jooble (API), Job Today, portales de empleo remoto
(Remotive, RemoteOK, Himalayas, Jobicy, Arbeitnow) y canales de Telegram. También se puede añadir una oferta a mano.
Las ofertas que llegan repetidas a través de agregadores (Jobleads, Jooble, Talent…) se reconocen y se ocultan.

**2. Filtra sin IA** (rápido y gratis), con el motivo visible para cada oferta descartada:
- inglés obligatorio B2/C1 ("valorable" no cuenta);
- euskera, catalán o gallego obligatorios;
- solo remoto o cerca de casa (sin mudanza);
- puestos de responsable o senior;
- prácticas no remuneradas;
- carné de conducir o vehículo propio obligatorio;
- palabras prohibidas definidas por el usuario.

**3. Evalúa** cada oferta con un modelo local (Ollama, `qwen2.5:14b`): % de encaje, requisitos, lo que falta, señales de alerta.

**4. Prepara la candidatura** para las mejores (Claude): CV adaptado a la oferta en PDF y DOCX,
optimizado para ATS, y carta de presentación en español.
El CV se genera a partir de una **base de datos personal** sobre el candidato, no del CV antiguo:
así los agentes no inventan experiencia. Si falta un dato, el agente pregunta en vez de suponer.

**5. Avisa por Telegram** con cada candidatura lista: un solo mensaje con la ficha y la carta, el CV en PDF bajo un botón,
y los botones "✅ Enviado", "🙈 Saltar" y "✏️ Corregir carta" (escribes qué cambiar y el agente la reescribe).

**6. Se ejecuta solo** con el Programador de tareas de Windows. Nunca envía nada sin mí.

## Interfaz web

React + TypeScript sobre una API en FastAPI. En español, inglés y ruso, con tema claro y oscuro.

| Candidaturas por etapa | Detalle de una oferta |
|---|---|
| ![Candidaturas](docs/screenshots/applications.jpg) | ![Oferta](docs/screenshots/job.jpg) |

- **Panel**: ofertas encontradas por día, embudo de candidaturas, fuentes, última ejecución del piloto automático.
- **Ofertas**: filtros por estado, encaje, modalidad, fecha y fuente. Los filtros viven en la URL, así que el botón «Atrás» funciona y una vista filtrada se puede compartir.
- **Candidaturas**: de borrador a respuesta, con el progreso de cada una.
- **Perfil**: CV por tipo de puesto, la base de datos personal y las preguntas pendientes de los agentes.

![Perfil](docs/screenshots/profile.jpg)

La demo usa la misma interfaz con datos ficticios en el navegador. Se publica sola en GitHub Pages con cada cambio en `web/`.

## Agentes

| # | Agente | Qué hace | Backend |
|---|---|---|---|
| 1 | Análisis de CV | perfil, puntos fuertes y débiles, palabras clave | Claude |
| 2 | Análisis de ofertas | % de encaje, requisitos, lo que falta | Ollama (local) |
| 3 | Carta de presentación | carta en español adaptada a la oferta | Claude |
| 4 | Adaptación de CV | perfil y palabras clave para la oferta | Claude |
| 5 | Auditoría ATS | palabras clave reales de las ofertas, criterios eliminatorios | Claude |
| 6 | CV nuevo | reescribe el CV para ATS (solo hechos reales) → PDF y DOCX | Claude |

El PDF final se comprueba como lo leería un ATS: se extrae el texto de nuevo y se recalcula la cobertura de palabras clave.

## Tecnología

**Backend:** Python · FastAPI · SQLite · Pydantic (salidas estructuradas de los modelos) · Anthropic SDK (Claude) ·
Ollama · requests/BeautifulSoup · fpdf2 y python-docx · API de Telegram Bot · Programador de tareas de Windows.

**Frontend:** React 19 · TypeScript · Vite · TanStack Query · React Router · i18next · CSS Modules ·
gráficos en SVG propios, sin librerías de UI.

**CI:** GitHub Actions (lint, build y despliegue de la demo en GitHub Pages).

## Puesta en marcha

```bat
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
copy .env.example .env      :: claves: Claude, Jooble, InfoJobs, Telegram

cd web
npm install
npm run build
cd ..
.venv\Scripts\python.exe -m jobhunter.api      :: interfaz web en http://localhost:8000
```

También está la interfaz anterior en Streamlit: `run.bat` → http://localhost:8501.

Autopiloto manual: `.venv\Scripts\python.exe -m jobhunter.pipeline [--skip-search] [--max-prepare N]`,
programación: `--install-schedule` / `--remove-schedule`.

Idiomas: la interfaz web, la app de Streamlit y el bot de Telegram están en español, inglés y ruso
(`web/src/i18n`, `locales/`). Los agentes escriben sus explicaciones en el idioma de la interfaz;
los CV y las cartas, en el idioma de la oferta (español o inglés).

## Cómo lo hice

Proyecto hecho con **Claude Code** (desarrollo asistido por IA). Yo definí qué necesitaba, las reglas de filtrado
a partir de mi experiencia real buscando trabajo, y probé el sistema con ofertas reales; la IA escribió el código
siguiendo esas indicaciones. Con JobHunter preparé y envié candidaturas reales.
