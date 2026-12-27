# Agente de IA y laboratorios guiados AWS

## Acompañamiento con tu agente de IA

Puedes usar cualquier agente de IA que lea archivos y ejecute comandos en esta carpeta. La skill `.agents/skills/instructor-saa-c03/SKILL.md` le explica el flujo.

Usa `Abrir-simulador.cmd` o `npm start`. Responde en modo práctica y registra, si quieres, tu confianza y razonamiento. Después de **Comprobar**, pulsa **Preparar consulta para tu agente**. El botón espera a que SQLite confirme el guardado.

Abre tu agente en la carpeta del proyecto y escríbele:

> Revisa mi última consulta del simulador. Explícame qué requisito interpreté mal y hazme una pregunta para comprobar que entendí.

También puedes pedir una revisión de tus últimas respuestas sin preparar una consulta. El agente lee `datos/progreso.sqlite`, relaciona los IDs con el banco y tiene en cuenta el orden de opciones mostrado, no solo las letras originales. Una consulta preparada conserva el contexto del momento en que la creaste.

Al revisar una consulta, el agente puede guardar una nota que aparecerá en **Agente de IA** y bajo esa pregunta. La plataforma consulta comentarios nuevos cada diez segundos durante la práctica o al abrir el panel del instructor. Guardar una respuesta no activa al agente automáticamente: la revisión ocurre cuando lo consultas. La aplicación no llama a ninguna API de IA, ni una clave de IA, ni una integración MCP obligatoria.

## Qué se guarda y dónde

| Tabla de `datos/progreso.sqlite` | Contenido |
| --- | --- |
| `study_state` | Estado del listado y la sesión activa, revisión y fecha de guardado. |
| `sessions` | Sesiones activas, completadas, descartadas y visibilidad en el listado. |
| `responses` | Opciones originales seleccionadas, orden mostrado, confirmación, resultado, marcado, confianza y razonamiento. |
| `session_timing` | Tiempo activo acumulado, límite del examen, inicio de medición, indicador parcial y pausa manual por sesión. |
| `question_timing` | Tiempo activo, tiempo para responder y visitas por pregunta y sesión. |
| `events` | Cambios y confirmaciones de respuestas, con fecha y contexto. |
| `consultations` | Solicitudes de revisión de pregunta o de laboratorio y contexto capturado. |
| `instructor_notes` | Comentarios escritos por el agente de IA. |
| `lab_runs` | Región, pasos marcados, estado declarado y evidencias de laboratorio. |

El archivo del banco `datos/preguntas.sqlite` se mantiene separado. Reconstruir preguntas no elimina tu progreso. SQLite usa WAL para permitir lecturas del instructor mientras estudias y transacciones para guardar un estado completo. La aplicación es para una persona en este equipo; no incorpora cuentas multiusuario. La API solo escucha en loopback y valida Host, Origin, JSON y encabezado local en operaciones de escritura. El archivo de progreso no se sirve como descarga estática.

Un mensaje **Guardando** aún no confirma persistencia. Espera **Progreso guardado en SQLite** antes de cerrar o consultar al agente. Si la conexión falla, se conserva una copia de navegador para exportar o recuperar. Si otra ventana modificó los datos, conserva esa copia y recarga antes de seguir. El listado muestra las últimas 200 sesiones; las antiguas y las ocultas siguen en SQLite. «Ocultar historial» limpia el listado y el repaso de errores, no destruye el registro.

## Herramienta de lectura y comentarios

Desde esta carpeta:

```powershell
npm run instructor -- --last 10
npm run instructor -- --request ID_DE_CONSULTA
```

Para dejar un comentario, el agente guarda el texto en un archivo local y ejecuta:

```powershell
npm run instructor -- --request ID_DE_CONSULTA --note instructor/notas/respuesta.txt
```

Esta herramienta lee el archivo SQLite directamente: no depende de que el navegador esté abierto. Si todavía no has iniciado el servidor, te indica cómo crear la base. Las respuestas de examen no se confirman ni se crean consultas hasta finalizar.

El instructor recibe también el tiempo activo de sesión y los tiempos por pregunta. Las consultas nuevas capturan esa medición junto a la respuesta. Puedes pedirle que identifique preguntas lentas o compare precisión y tiempo. En práctica se separa el tiempo hasta comprobar de la revisión posterior; las pausas se excluyen. Las sesiones anteriores sin cronómetro no tienen tiempo por pregunta y las mediciones parciales se identifican explícitamente.

## Respaldo completo

**Mi progreso → Exportar respaldo** exporta sesiones y una copia legible de los laboratorios y consultas. **Restaurar respaldo** combina las sesiones y puede recuperar una sesión activa; no importa automáticamente los comentarios y laboratorios incluidos.

Para conservar toda la información crea una copia consistente de SQLite, incluso con el servidor abierto:

```powershell
npm run instructor -- --backup respaldos/progreso-2026-10-11.sqlite
```

El destino debe ser un archivo nuevo dentro del proyecto. Para restaurarlo, detén el servidor, conserva como respaldo el conjunto actual `progreso.sqlite` y, si existen, `progreso.sqlite-wal` y `progreso.sqlite-shm`, y coloca la copia consistente como `datos/progreso.sqlite` sin dejar sidecars antiguos junto a ella. Si necesitas restaurar, pide ayuda al agente para preparar las rutas concretas. No copies solo el archivo principal mientras el servidor está escribiendo: el WAL puede contener cambios todavía no incorporados a ese archivo.

## Preparar tu cuenta AWS

Sí puedes practicar en tu propia cuenta. Los seis laboratorios iniciales están en **Laboratorios AWS** y en `datos/practicas.json`.

1. Usa una cuenta o entorno de aprendizaje y recursos nuevos con prefijo `saa-lab-`. Trabaja con un principal autorizado y permisos apropiados para el alcance; evita usar root para los ejercicios.
2. Elige una región, identifica tu plan y comprueba créditos, vencimiento y consumo de Free Tier. Sus beneficios dependen de tu cuenta y de la fecha de creación. No se asume que un laboratorio sea gratuito. [AWS Free Tier](https://aws.amazon.com/free/free-tier-faqs/), [seguimiento de uso](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/tracking-free-tier-usage.html).
3. Define un presupuesto de laboratorio y consulta las tarifas de los servicios y región antes de crear recursos. AWS Budgets puede avisar de gasto; no es un límite instantáneo garantizado. [AWS Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html).
4. Sigue los pasos de creación, comprueba el resultado y realiza la limpieza de los recursos que creaste. Anota nombres/IDs y evidencia de eliminación. No cambies recursos existentes para completar el ejercicio.

Las guías muestran qué genera costo y límites de uso sugeridos. Una estimación monetaria concreta requiere la región, volumen, duración y beneficios de tu cuenta; defínela con el agente al comenzar una práctica. El simulador no recibe credenciales ni crea recursos AWS. Los pasos y evidencias son declarados por ti; no se han desplegado estos laboratorios en tu cuenta ni verificado automáticamente sus recursos.

Puedes pedirle al agente:

> Guíame en `sqs-reintentos` en us-east-1. Revisemos los costos antes de empezar. Quiero hacerlo con la consola y avanzar un paso a la vez.

El agente revisa contigo el objetivo, el alcance, los nombres de recursos y el costo; después le compartes lo observado en cada paso y comprueban el aprendizaje y la limpieza.

## Laboratorios iniciales

| ID | Tema | Duración aproximada | Alcance |
| --- | --- | --- | --- |
| `s3-versiones` | Versiones y delete marker | 25 min | Dos versiones de un archivo pequeño en un bucket privado. |
| `s3-privado` | Block Public Access y Object Ownership | 20 min | Comparar lectura autenticada y anónima; mantener el bucket privado. |
| `sqs-reintentos` | Visibility timeout y DLQ | 30 min | Dos colas Standard y un mensaje; consumidor manual. |
| `dynamodb-query` | Query, Scan y consistencia | 30 min | Tabla On-Demand con seis ítems ficticios. |
| `vpc-rutas` | Subredes y tablas de rutas | 30 min | Solo red, sin instancias, NAT ni endpoints de interfaz. |
| `lambda-sqs` | Event source mapping y reintentos | 40 min | Dos colas, función pequeña, rol limitado y logs. |

Son ejercicios del concepto indicado, no reproducciones completas de todas las arquitecturas de las preguntas. RDS Multi-AZ, NAT, DAX y recuperación entre regiones requieren otro alcance y una evaluación de costos antes de desplegarlos.

## Código para el laboratorio Lambda + SQS

En una función Node.js, conserva `index.handler` y utiliza este contenido en `index.mjs`:

```javascript
export const handler = async (event) => {
  for (const record of event.Records) {
    console.log({ messageId: record.messageId, body: record.body });
    if (record.body === 'error') {
      throw new Error('Fallo intencional del laboratorio SAA');
    }
  }
  return {};
};
```

Configura **batch size 1**, batching window 0 y timeout 3 segundos; la cola de origen usa visibility timeout 30 segundos. El ejercicio falla la invocación completa para observar redelivery. No es código de producción ni implementa idempotencia o respuestas parciales. [AWS: event source mapping SQS](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-configure.html), [procesamiento y respuestas parciales](https://docs.aws.amazon.com/lambda/latest/dg/with-sqs.html).

El rol de ejecución debe confiar en `lambda.amazonaws.com` y permitir `sqs:ReceiveMessage`, `sqs:DeleteMessage` y `sqs:GetQueueAttributes` sobre el ARN de **la cola origen del laboratorio**, además de los permisos de escritura en su log group. Si usas cifrado KMS con clave propia necesitarás permisos aplicables adicionales; el laboratorio básico evita añadir esa complejidad. Configura los ARN concretos durante la práctica, sin dar acceso administrativo general. Elimina mapping, función, colas, logs y rol propio al terminar.

## Diagramas

Los SVG locales son imágenes ampliables y accesibles, con títulos y descripciones. El catálogo actual contiene 37 esquemas asociados explícitamente a 130 preguntas. Se muestran después de comprobar la respuesta en modo práctica y al desplegar una pregunta del banco. En la sesión de examen no aparecen.

Los esquemas explican patrones y sus límites: instancias Multi-AZ frente a lectores, caché DAX, cargas frente a lecturas por rangos S3, fan-out, consumidores Lambda, políticas IAM, red y recuperación. No sustituyen todos los detalles del enunciado ni usan una supuesta arquitectura oficial de AWS. 
