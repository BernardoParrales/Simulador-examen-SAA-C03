# Simulador AWS SAA-C03

Simulador local para preparar AWS SAA-C03. Un agente de IA puede acompañar al usuario como instructor, sin añadir una API de IA a la aplicación. El progreso está en `datos/progreso.sqlite`; el banco, en `datos/preguntas.sqlite` y `datos/preguntas.json`.

## Instructor

Para revisar respuestas o consultas, analizar el progreso o guiar un laboratorio, lee y sigue [.agents/skills/instructor-saa-c03/SKILL.md](.agents/skills/instructor-saa-c03/SKILL.md). Hazlo cuando el usuario lo pida.

## Mantenimiento

- No reconstruyas ni elimines `datos/progreso.sqlite` al actualizar preguntas, ni le copies respuestas ficticias.
- Para un respaldo completo usa `npm run instructor -- --backup respaldos/ARCHIVO_NUEVO.sqlite`. El servidor usa WAL; no copies solo el archivo principal mientras esté escribiendo.
- No añadas una API de IA.
- No ejecutes pruebas automatizadas salvo solicitud del usuario.
- No delegues a subagentes salvo solicitud explícita del usuario.
