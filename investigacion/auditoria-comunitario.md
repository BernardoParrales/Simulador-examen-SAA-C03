# Auditoría del banco comunitario

Fecha de revisión: 10 de octubre de 2026.

Se realizó un **screening de 298 enunciados y opciones** del archivo original. Se identificaron **60 exclusiones**: 43 por claves incorrectas, ambigüedad, premisas obsoletas o requisitos insuficientes y 17 por repetición sustancial. Se propusieron **18 correcciones** de explicaciones o de precisión del enunciado.

`reviewedCount` significa ítems examinados para detectar problemas. **No significa 298 preguntas contrastadas individualmente y aprobadas por AWS.** Se consultó documentación oficial de forma dirigida para comprobar los hallazgos de mayor impacto. La ausencia de un hallazgo no constituye una garantía de exactitud; las preguntas restantes siguen siendo material comunitario.

La lista permite aplicar una capa de curación y conservar intacto el archivo original y su licencia. Las exclusiones no desaparecen de la evidencia: quedan registradas por ID con su motivo. Los duplicados se detectaron por criterio evaluado, opciones y decisión arquitectónica; no sólo por igualdad de texto. Dos preguntas sobre un servicio pueden conservarse cuando evalúan decisiones distintas.

## Hallazgos principales

- **Clave incorrecta:** 01-18 asigna Stop guessing capacity a Performance Efficiency. AWS lo documenta en Reliability.
- **Servicios retirados:** 03-28 y 05-22 recomiendan QLDB después de su fin de soporte; 11-6 usa Kinesis Data Analytics for SQL después de su retirada.
- **Cifrado S3:** 09-12 parte de crear un bucket sin cifrado. Las nuevas cargas se cifran automáticamente; si se quiere evaluar KMS debe indicarse ese requisito.
- **Multi-AZ RDS:** debe distinguirse el despliegue de instancia con un standby no legible del clúster con dos standbys que sí atienden lecturas.
- **DynamoDB:** soporta transacciones ACID entre items/tablas y Global Tables admite MREC y MRSC. No ofrece submilisegundo para escrituras como requisito universal.
- **STS:** una sesión AssumeRole dura como máximo doce horas; acceso válido durante siete días requiere otra condición además de emitir credenciales.
- **Costos/escalado:** memoria Lambda también cambia CPU; autoescalado y capacidad on-demand tienen límites. No se justifican ahorros constantes ni picos instantáneos garantizados.
- **Athena:** una alerta diaria del workgroup no equivale a cancelar consultas que superan un límite por consulta.

## Exclusiones

| ID | Motivo | Referencia del criterio |
| --- | --- | --- |
| 01-4 | Ambigua: PaaS y FaaS abstraen servidores y SO; no especifica patrón de aplicación ni disparadores para descartar Lambda. | [AWS](https://docs.aws.amazon.com/lambda/latest/dg/scaling-behavior.html) |
| 01-18 | Clave incorrecta: Stop guessing capacity es principio de Reliability (opción C), no Performance Efficiency (B). | [AWS](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/design-principles.html) |
| 02-2 | STS AssumeRole no emite sesiones de siete días; requiere política de expiración del derecho a renovar o una solución de acceso a objetos mejor especificada. | [AWS](https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRole.html) |
| 02-3 | Las opciones A y C expresan lo mismo. El deny del código sólo restringe cuentas distintas, no todos los buckets salvo uno; el deny implícito no anula otros allows. | [AWS](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html) |
| 02-4 | Varias opciones permiten exigir MFA: política IAM y bucket policy. No define contexto que haga única B. | [AWS](https://docs.aws.amazon.com/AmazonS3/latest/userguide/example-bucket-policies.html) |
| 02-5 | aws:CurrentTime compara fechas y horas completas; no representa directamente un horario recurrente diario 09:00–17:00. | [AWS](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements_condition_operators.html) |
| 02-11 | Falta Effect del statement; la condición IpAddress puede aplicarse a Allow o Deny. Ambas opciones A/B dependen de ese dato. | [AWS](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements_condition_operators.html) |
| 02-20 | Selección arbitraria de dos acciones: MFA protege sesiones raíz, no una lista exclusiva de login y cambios de cuenta. | [AWS](https://docs.aws.amazon.com/IAM/latest/UserGuide/root-user-best-practices.html) |
| 03-12 | Dedicated Instances también usan hardware dedicado a una cuenta. Falta requisito de control de host/licencias para distinguir Dedicated Hosts. | [AWS](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/dedicated-instance.html) |
| 03-17 | Health check grace period evita sustitución prematura por Auto Scaling; el balanceador envía tráfico según sus health checks. No garantiza que el grace period impida recibir tráfico. | [AWS](https://docs.aws.amazon.com/autoscaling/ec2/userguide/health-check-grace-period.html) |
| 03-28 | Amazon QLDB finalizó soporte el 31 de julio de 2025; no es recomendación actual para diseñar una aplicación. | [AWS](https://docs.aws.amazon.com/qldb/latest/developerguide/getting-started-step-7.html) |
| 04-1 | S3 Standard e Intelligent-Tiering Frequent Access ofrecen rendimiento de milisegundos comparable; no justifica un único ganador por latencia/throughput. | [AWS](https://aws.amazon.com/s3/storage-classes/) |
| 04-8 | AWS también administra las claves KMS administradas por AWS; falta criterio de claves administradas específicamente por S3, menor costo o auditoría para distinguir B/C. | [AWS](https://docs.aws.amazon.com/AmazonS3/latest/userguide/default-bucket-encryption.html) |
| 04-19 | Versioning recupera versiones ante borrado/sobrescritura; no acelera restauración de backup. Falta clase de almacenamiento y RTO. | [AWS](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Versioning.html) |
| 05-2 | DynamoDB promete rendimiento de milisegundos de un dígito; no submilisegundo para lecturas y escrituras sin caché. | [AWS](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html) |
| 05-10 | Read replicas y ElastiCache pueden reducir carga de lectura; faltan tolerancia a datos obsoletos y patrón de consultas/costos para declarar más económica una opción. | [AWS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html) |
| 05-12 | B (manual snapshots) puede cumplir 90 días; C también. No se exige recuperación a punto en el tiempo durante primeros 35 días. | [AWS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithAutomatedBackups.html) |
| 05-22 | Amazon QLDB finalizó soporte el 31 de julio de 2025; no es recomendación actual para diseñar una aplicación. | [AWS](https://docs.aws.amazon.com/qldb/latest/developerguide/getting-started-step-7.html) |
| 06-9 | No indica cómo fallan los health checks ni tipo de grupo/balanceador; varios ajustes pueden reducir fallos transitorios. | [AWS](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html) |
| 06-12 | WAF con IP set y NACL con deny pueden bloquear IPs; falta tipo de aplicación/capa objetivo. | [AWS](https://docs.aws.amazon.com/waf/latest/developerguide/waf-ip-set-managing.html) |
| 06-15 | Route 53 y ACM no son obligatorios: puede usar otro DNS y un certificado válido importado/IAM según requisitos de CloudFront. Falta opción genérica correcta. | [AWS](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/CNAMEs.html) |
| 07-17 | Obliga a seleccionar crear claves nuevas antes de eliminar las expuestas; una credencial comprometida debe desactivarse inmediatamente, sin esperar a reemplazarla. No hay tres respuestas inequívocas. | [AWS](https://docs.aws.amazon.com/IAM/latest/UserGuide/access-keys-admin-managed.html) |
| 08-43 | ECS Anywhere y EKS Anywhere pueden ejecutar contenedores en servidores propios; el enunciado no requiere ECS ni excluye Kubernetes. | [AWS](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/ecs-anywhere.html) |
| 09-12 | S3 cifra por defecto todas las nuevas cargas con SSE-S3 desde enero de 2023. El ejemplo de crear un bucket sin cifrado es obsoleto; tampoco especifica KMS. | [AWS](https://docs.aws.amazon.com/AmazonS3/latest/userguide/default-bucket-encryption.html) |
| 09-13 | Secrets Manager y Parameter Store soportan cifrado y versiones; falta costo, rotación u otro criterio para distinguirlos. | [AWS](https://docs.aws.amazon.com/secretsmanager/latest/userguide/whats-in-a-secret.html) |
| 09-20 | CloudTrail Lake y Athena consultan historia con SQL; falta ubicación actual de los cinco años de logs, frecuencia y criterio de eficiencia. | [AWS](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-lake.html) |
| 11-6 | Kinesis Data Analytics for SQL dejó de operar el 27 de enero de 2026; usar nombre/servicio actual requiere reescribir opciones. | [AWS](https://docs.aws.amazon.com/kinesisanalytics/latest/dev/discontinuation.html) |
| 11-7 | EMR y AWS Glue ejecutan Spark con infraestructura administrada; no especifica personalización de clúster, ETL o dependencia que distinga B/C. | [AWS](https://docs.aws.amazon.com/glue/latest/dg/what-is-glue.html) |
| 11-14 | CloudWatch Logs Insights ya soporta SQL; el costo relativo de exportar a S3/Athena depende de volumen, retención y frecuencia. | [AWS](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/AnalyzingLogData.html) |
| 11-17 | Permisos de Glue Catalog por sí solos no restringen los datos en S3. Requiere aclarar permisos S3/Lake Formation y posibles accesos alternos. | [AWS](https://docs.aws.amazon.com/athena/latest/ug/lf-athena-user-permissions.html) |
| 11-20 | Confunde alerta por volumen diario del workgroup con límite por consulta: el primero no cancela consultas automáticamente. | [AWS](https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html) |
| 12-3 | Backup and restore puede satisfacer RPO 1h/RTO 4h y ser más barato; faltan tamaño y tiempo real de restauración para exigir Pilot light. | [AWS](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html) |
| 12-15 | DynamoDB sí admite transacciones ACID entre items/tablas y escala lectura; falta requisito relacional para excluirlo. | [AWS](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html) |
| 12-16 | Lambda y DynamoDB on-demand tienen cuotas y velocidad de escalado; no garantizan un salto instantáneo 10x sin preparación. Scheduled scaling también puede cumplir un lanzamiento previsible. | [AWS](https://docs.aws.amazon.com/lambda/latest/dg/scaling-behavior.html) |
| 12-17 | Atribuye causa a geografía sin métricas ni diagnósticos; varias causas de latencia pueden justificar otras opciones. | [AWS](https://docs.aws.amazon.com/wellarchitected/latest/performance-efficiency-pillar/monitor-resources.html) |
| 13-1 | La duración futura sólo está garantizada durante dos años; una reserva de tres años introduce compromiso adicional, Spot tampoco se descarta explícitamente. | [AWS](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-reserved-instances.html) |
| 13-11 | Programar conversiones Single-AZ/Multi-AZ no garantiza disponibilidad al inicio del horario ni tiempo/costo fijo; faltan motor, duración de conversión y objetivos operativos. | [AWS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html) |
| 13-13 | Reducir memoria Lambda reduce CPU y puede aumentar duración; consumo máximo de memoria no basta para inferir ahorro de seis veces ni elegir 512 MB sin medición. | [AWS](https://docs.aws.amazon.com/lambda/latest/dg/configuration-memory.html) |
| 13-20 | No especifica tolerancia a interrupciones ni capacidad Spot disponible y tiempo de arranque; la arquitectura no garantiza manejar un salto instantáneo 10x. | [AWS](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-spot-instances.html) |
| 14-7 | Enable Multi-AZ también escala lecturas si es Multi-AZ DB cluster; faltan tipo de despliegue y motor para exigir exactamente A,D,E. | [AWS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html) |
| 14-11 | Un Allow a un rol no revoca otros Allows de identidad/recurso en la misma cuenta. Varias estrategias de Deny pueden cumplir; no define política completa. | [AWS](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html) |
| 14-14 | Costo de Client VPN frente a Site-to-Site VPN depende de usuarios, horas, conectividad existente y endpoints; no proporciona esos datos. | [AWS](https://aws.amazon.com/vpn/pricing/) |
| 14-15 | No incluye colas de prioridad en la opción marcada. Step Functions orquesta pero no es una cola priorizada por sí solo. | [AWS](https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html) |
| 01-19 | Duplicado sustancial de 01-9: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 01-9. | [AWS](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_introduction.html) |
| 01-21 | Duplicado sustancial de 01-9: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 01-9. | [AWS](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_introduction.html) |
| 13-7 | Duplicado sustancial de 01-26: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 01-26. | [AWS](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_introduction.html) |
| 03-25 | Duplicado sustancial de 01-17: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 01-17. | [AWS](https://aws.amazon.com/wavelength/) |
| 06-21 | Duplicado sustancial de 01-17: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 01-17. | [AWS](https://aws.amazon.com/wavelength/) |
| 04-4 | Duplicado sustancial de 01-2: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 01-2. | [AWS](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html) |
| 12-9 | Duplicado sustancial de 01-2: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 01-2. | [AWS](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html) |
| 05-21 | Duplicado sustancial de 03-27: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 03-27. | [AWS](https://docs.aws.amazon.com/keyspaces/latest/devguide/what-is-keyspaces.html) |
| 08-5 | Duplicado sustancial de 03-14: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 03-14. | [AWS](https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html) |
| 12-11 | Duplicado sustancial de 03-14: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 03-14. | [AWS](https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html) |
| 12-7 | Duplicado sustancial de 03-1: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 03-1. | [AWS](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-spot-instances.html) |
| 13-2 | Duplicado sustancial de 03-1: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 03-1. | [AWS](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-spot-instances.html) |
| 12-6 | Duplicado sustancial de 08-7: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 08-7. | [AWS](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-what-is.html) |
| 12-13 | Duplicado sustancial de 08-1: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 08-1. | [AWS](https://docs.aws.amazon.com/sns/latest/dg/welcome.html) |
| 13-6 | Duplicado sustancial de 12-20: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 12-20. | [AWS](https://docs.aws.amazon.com/solutions/latest/instance-scheduler-on-aws/solution-overview.html) |
| 13-16 | Duplicado sustancial de 01-15: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 01-15. | [AWS](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html) |
| 11-24 | Duplicado sustancial de 08-46: mismo criterio de elección y habilidad evaluada con cambios superficiales de redacción. Se conserva 08-46. | [AWS](https://docs.aws.amazon.com/msk/latest/developerguide/what-is-msk.html) |

## Correcciones propuestas

| ID | Cambio | Referencia |
| --- | --- | --- |
| 01-2 | Actualizar explicación y, cuando corresponde, distractores. | [AWS](https://aws.amazon.com/s3/transfer-acceleration/) |
| 01-3 | Actualizar explicación y, cuando corresponde, distractores. | [AWS](https://docs.aws.amazon.com/AmazonS3/latest/userguide/default-bucket-encryption.html) |
| 02-17 | Actualizar explicación y, cuando corresponde, distractores. | [AWS](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html) |
| 03-19 | Actualizar explicación y, cuando corresponde, distractores. | [AWS](https://docs.aws.amazon.com/lambda/latest/dg/scaling-behavior.html) |
| 04-14 | Actualizar explicación y, cuando corresponde, distractores. | [AWS](https://docs.aws.amazon.com/ebs/latest/userguide/snapshot-archive.html) |
| 05-7 | Precisar enunciado y explicación. | [AWS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html) |
| 05-11 | Actualizar explicación y, cuando corresponde, distractores. | [AWS](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GlobalTables.html) |
| 08-2 | Precisar enunciado y explicación. | [AWS](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-exactly-once-processing.html) |
| 08-3 | Actualizar explicación y, cuando corresponde, distractores. | [AWS](https://docs.aws.amazon.com/streams/latest/dev/service-sizes-and-limits.html) |
| 11-18 | Precisar enunciado y explicación. | [AWS](https://docs.aws.amazon.com/streams/latest/dev/developing-producers-with-sdk.html) |
| 12-19 | Actualizar explicación y, cuando corresponde, distractores. | [AWS](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html) |
| 12-20 | Actualizar explicación y, cuando corresponde, distractores. | [AWS](https://docs.aws.amazon.com/solutions/latest/instance-scheduler-on-aws/solution-overview.html) |
| 13-9 | Actualizar explicación y, cuando corresponde, distractores. | [AWS](https://docs.aws.amazon.com/cost-management/latest/userguide/ce-forecast.html) |
| 13-15 | Actualizar explicación y, cuando corresponde, distractores. | [AWS](https://aws.amazon.com/cloudfront/pricing/) |
| 13-17 | Precisar enunciado y explicación. | [AWS](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/reserved-instances-types.html) |
| 13-18 | Precisar enunciado y explicación. | [AWS](https://docs.aws.amazon.com/ebs/latest/userguide/general-purpose.html) |
| 14-3 | Actualizar explicación y, cuando corresponde, distractores. | [AWS](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock-configure.html) |
| 14-8 | Precisar enunciado y explicación. | [AWS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html) |

El texto completo de cada corrección está en [auditoria-comunitario.json](auditoria-comunitario.json). Las conclusiones sobre ambigüedad son juicio de curación basado en el enunciado, las opciones y los comportamientos documentados, no una afirmación de que AWS publique una clave oficial para estas preguntas.

## Límites de la revisión

No se evaluó una correspondencia con preguntas reales del examen. No se confirmó el origen humano o generado de cada pregunta, ni se realizó una revisión exhaustiva de cada cifra, cuota o precio de todas las explicaciones. Las páginas de AWS pueden cambiar y sus nombres o cuotas pueden superar el temario particular del examen. Para decisiones reales, volver a consultar la documentación y medir el comportamiento del sistema.

Las precisiones de enunciado son adaptaciones identificadas. El original permanece disponible para comparar. Antes de presentar una pregunta corregida, sustituir también las listas auxiliares `why` y `others` derivadas del texto antiguo; no combinar una explicación nueva con justificaciones antiguas contradictorias.

