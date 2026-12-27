# Simulador de práctica AWS Solutions Architect Associate (SAA-C03)

Simulador local para preparar la certificación **AWS Certified Solutions Architect – Associate (SAA-C03)**. Lo armé con ayuda de un agente de IA mientras estudiaba para mi examen, que aprobé en octubre de 2026, y lo publico por si le sirve a alguien más.

Corre en tu máquina, sin cuentas ni servicios externos, y guarda tu progreso en SQLite.

![Vista del simulador](simulador/vista-previa.png)

> Proyecto independiente de estudio. No está afiliado a AWS ni avalado por AWS. No contiene preguntas del examen real ni material de cursos de pago.

## Qué incluye

- **430 preguntas de práctica**: 192 en español, escritas para este proyecto, y 238 en inglés de un banco comunitario con licencia MIT.
- **Explicaciones con enlaces** a la documentación de AWS. En las preguntas en español se explica cada opción, no solo la correcta.
- **Modo examen**: 65 preguntas, 130 minutos y un reparto por dominio parecido al oficial (30/26/24/20).
- **Modo práctica** con filtros por dominio, tema, idioma y preguntas falladas.
- **37 diagramas de arquitectura** asociados a 130 preguntas, para ver cómo se relacionan los servicios.
- **32 escenarios de arquitectura y decisiones**, en 16 pares donde cambia un requisito y cambia la respuesta.
- **134 conceptos enlazados** a la documentación de AWS.
- **Seis laboratorios guiados** para practicar en tu cuenta de AWS. Revisa los costos antes de crear recursos.
- **Cronómetros** por sesión y por pregunta, e historial de resultados.

![Pregunta con su explicación y su diagrama](simulador/vista-arquitectura.png)

## Cómo usarlo

Necesitas **Node.js 22.13 o posterior**. No hay dependencias que instalar.

1. Clona o descarga este repositorio.
2. En la carpeta del proyecto, ejecuta:

   ```bash
   npm start
   ```

3. Abre <http://127.0.0.1:8787/simulador/> en el navegador.

En Windows también puedes hacer doble clic en `Abrir-simulador.cmd`, y detenerlo con `Detener-simulador.cmd`.

Si no quieres instalar Node.js, abre `simulador/index.html` directamente. En ese modo el progreso se guarda solo en el navegador, y no funcionan las consultas al instructor ni el registro de los laboratorios.

Tu progreso queda en `datos/progreso.sqlite`, que se crea al iniciar y está excluido del repositorio.

## Cómo estudiar con esto

1. Haz un simulacro temprano para saber dónde estás.
2. Revisa las respuestas falladas y también las que acertaste con dudas.
3. Usa los diagramas. Ver cada servicio dibujado junto a los que se conectan con él ayuda más que memorizar definiciones.
4. Contrasta siempre con la [guía oficial del examen](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html) y las [preguntas de muestra oficiales](https://d1.awsstatic.com/training-and-certification/docs-sa-assoc/AWS-Certified-Solutions-Architect-Associate_Sample-Questions_C03.pdf).

## Usar un agente de IA como instructor

Es opcional. El simulador se puede usar junto a cualquier agente de IA que lea archivos y ejecute comandos en tu equipo, por ejemplo Codex, Claude Code o Cursor. La aplicación no llama a ninguna API de IA: el agente lee tus respuestas y te deja comentarios que aparecen en ella.

1. Responde una pregunta en modo práctica y pulsa **Preparar consulta para tu agente**.
2. Abre tu agente en la carpeta del proyecto y escríbele: «Revisa mi última consulta del simulador».
3. Lee el comentario en la sección **Agente de IA** o debajo de la pregunta.

El proyecto incluye una skill que explica al agente cómo trabajar con el simulador: [`.agents/skills/instructor-saa-c03/SKILL.md`](.agents/skills/instructor-saa-c03/SKILL.md). En `.claude/skills/` hay un acceso a la misma skill para los agentes que buscan ahí. Si el tuyo no carga skills, pídele que lea ese archivo o [AGENTS.md](AGENTS.md). El detalle está en [06-instructor-y-practicas-aws.md](06-instructor-y-practicas-aws.md).

Tu agente puede enviar a su proveedor lo que lee, incluidas tus respuestas y tu razonamiento. No escribas credenciales ni datos privados en el simulador.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `simulador/` | Aplicación web y diagramas |
| `datos/` | Banco de preguntas en JSON y SQLite, conceptos y laboratorios |
| `scripts/` | Servidor local, guardado del progreso y herramienta del instructor |
| `.agents/skills/` | Skill para usar un agente de IA como instructor |
| `.claude/skills/` | Acceso a la misma skill para agentes que usan esa ruta |
| `AGENTS.md` y `CLAUDE.md` | Instrucciones del proyecto para el agente |
| `investigacion/` | Auditoría del banco comunitario: exclusiones y correcciones |
| `licencias/` | Licencia y avisos del banco comunitario |
| `tests/` | Pruebas del banco y de la lógica (`npm test`) |

## Licencia y procedencia

- El código, las preguntas en español, los laboratorios y los diagramas se publican bajo licencia [MIT](LICENSE).
- Las preguntas en inglés vienen de [ChathurangaVKD/AWS-Certified-Solutions-Architect-Associate-SAA-C03](https://github.com/ChathurangaVKD/AWS-Certified-Solutions-Architect-Associate-SAA-C03), también MIT. Sus avisos están en [`licencias/`](licencias/AVISOS.md).
- AWS y los nombres de sus servicios son marcas de sus titulares.

El banco se revisó en octubre de 2026 y puede tener errores. AWS cambia sus servicios y exámenes con frecuencia, así que verifica lo que estudies en la documentación vigente. Aprobar aquí no garantiza aprobar el examen.
