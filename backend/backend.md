# Documentación técnica del backend de Proyecto Ágora

**Alcance:** código TypeScript de `src`, configuración de `package.json`/`tsconfig.json` y nombres de variables de entorno. No se leyó `node_modules` ni se inspeccionaron valores de secretos de `.env`. Describe el código; las relaciones inferidas no certifican el esquema físico desplegado.

## Índice


1. [Alcance y mapa del código](#1-alcance-y-mapa-del-código)
2. [Stack, configuración y scripts](#2-stack-configuración-y-scripts)
3. [Arranque de Express, conexión y cron](#3-arranque-de-express-conexión-y-cron)
4. [Arquitectura por features y flujo de petición](#4-arquitectura-por-features-y-flujo-de-petición)
5. [Middlewares, respuestas y errores](#5-middlewares-respuestas-y-errores)
6. [Montaje de rutas, origen y roles](#6-montaje-de-rutas-origen-y-roles)
7. [Catálogo completo de endpoints montados](#7-catálogo-completo-de-endpoints-montados)
8. [Inventario y explicación de features](#8-inventario-y-explicación-de-features)
9. [Archivos globales y de entrada](#9-archivos-globales-y-de-entrada)
10. [Modelos Sequelize y atributos](#10-modelos-sequelize-y-atributos)
11. [Relaciones Sequelize configuradas](#11-relaciones-sequelize-configuradas)
12. [Convenciones observadas](#12-convenciones-observadas)
13. [Catálogo de mensajes `ERROR.*` y `SUCCESS.*`](#13-catálogo-de-mensajes-error-y-success)
14. [Inconsistencias y límites visibles en el código](#14-inconsistencias-y-límites-visibles-en-el-código)
15. [Comandos de uso](#15-comandos-de-uso)

## 1. Alcance y mapa del código

Se inspeccionaron 184 archivos `.ts` en `src`; la raíz del backend también contiene `package.json`, `package-lock.json`, `tsconfig.json`, `.env` y `.vscode`. No se observó un router versionado ni hostname/base URL fijo. Las rutas de este documento son paths desde la raíz HTTP e incluyen `/api`, configurado en la app. Se registran nombres de variables de `.env`, no sus valores.

- `src\app.ts`: construcción y configuración de Express, conexión DB, health check, router y `listen`.
- `src\index.ts`: valida el entorno antes de cargar la app, selecciona el puerto, espera la inicialización de la app y activa cron.
- `src\global\config\env.config.ts`: carga el entorno, valida `JWT_SECRET` al arrancar y expone el secreto ya inicializado a autenticación y emisión de tokens.
- `src\router\router.ts`: montaje de `/public` y `/private`.
- `src\features\`: routers y funcionalidades por rol (`(global)`, `(clients)`, `(employees)`, `(business)`), agrupadas por recurso y separadas por operación cuando hay varias.
- `src\global\`: Sequelize, asociaciones, middlewares, helpers, tipos, librerías y cron.

## 2. Stack, configuración y scripts

### Dependencias declaradas

| Área | Paquetes en `package.json` |
|---|---|
| HTTP | `express` 5, `cors` |
| TypeScript | TypeScript 5, `ts-node`, `ts-node-dev`, `tsx`, `tsc-alias`, `tsconfig-paths` |
| Persistencia | Sequelize 6, `mysql2`, `sequelize-cli` |
| Validación | Zod 4 |
| Identidad | `jsonwebtoken`, `bcrypt`, `uuid` |
| Fechas | `dayjs`, `date-fns` |
| Archivos | `multer`, `cloudinary`, `multer-storage-cloudinary` |
| Tareas/entorno | `node-cron`, `dotenv` |

El paquete figura como `baberia`, versión `1.0.0`, CommonJS. Scripts declarados:

| Script | Comando | Efecto previsto |
|---|---|---|
| `npm run dev` | `ts-node-dev --respawn src/index.ts` | Desarrollo con reinicio ante cambios. |
| `npm run build` | `tsc` | Compila `src` a `dist`, generando `dist/index.js`. |
| `npm start` | `node dist/index.js` | Ejecuta el punto de entrada compilado; requiere build previo y entorno válido. |

No hay scripts `test`, `lint` ni `format`. `tsconfig.json` limita la compilación a `src/**/*`, con `rootDir: ./src`, `outDir: ./dist`, `target: ES6`, `module: CommonJS`, `strict: true` y `esModuleInterop: true`.

### Entorno y Sequelize

Variables referenciadas: `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `PORT`, `JWT_SECRET`, `CLOUD_NAME`, `API_KEY`, `API_SECRET`. `JWT_SECRET` se valida una vez antes de cargar la aplicación; si falta, el proceso falla al inicio y no espera a una petición autenticada. Sequelize usa MySQL, timezone `+00:00`, `dateStrings: true`, `typeCast: true`, `logging: false`, pool `max:20`, `min:0`, `acquire:30000`, `idle:10000`. No se ve `sync()` de modelos, migraciones ni inicialización de tablas.

## 3. Arranque de Express, conexión y cron

### `src\app.ts`

1. Se importa dinámicamente desde `src\index.ts` después de validar el entorno; carga Express/CORS, router, error handler, tipos, asociaciones DB y pool.
2. Exporta `app(port = 3000)` async y crea Express. La carga/validación del entorno pertenece al punto de entrada.
3. Registra `cors()` sin opciones y `express.json()` antes de rutas.
4. Ejecuta `setupAssociations()`; espera `db_pool.authenticate()`. Si falla, imprime error y ejecuta `process.exit(1)`.
5. Define `GET /`, que devuelve `{success:true,result:{Headers:req.headers},message:"backend en linea"}`.
6. Monta router en `/api`, luego `globalErrorHandler`, llama `App.listen(port, ...)` y devuelve la instancia.

No se registra `express.urlencoded()` ni límite JSON personalizado. Cargas multipart se manejan con Multer. CORS no recibe una whitelist explícita.

### `src\index.ts` y tareas cron

`main()` llama `initializeEnvironment()` antes de importar dinámicamente la app o el cron; `JWT_SECRET` ausente hace fallar el inicio. Selecciona `PORT` si es un entero positivo y, si falta/no es válido, usa `3000`. Espera `app(port)` y luego llama `initCronJobs()`; los errores de arranque se reportan y marcan el proceso con código de salida no cero.

`global/cron/start/start.cron.ts` arranca sólo `HourlyJobs()`, con expresión `0 * * * *`; `DailyJobs()` existe, pero su llamada está comentada. La programación no indica timezone. `global/cron/tasks/hourly/hourly.tasks.ts` busca reservas `status=1` entre `now - 600 días` y ahora, aunque el log las llama pendientes “hoy”. Para cada una calcula vencimiento `reservation_datetime + reservation_occupied_slots * 5 min`; si venció, cambia status a `2`. Errores individuales se registran y el bucle continúa. `daily/daily.tasks.ts` está vacío. El timeout para cron corre independientemente de que la promesa `app()` ya haya autenticado DB y ejecutado `listen`.

## 4. Arquitectura por features y flujo de petición

La estructura agrupa las features bajo `(rol)/<recurso>`. Cuando un recurso tiene varias operaciones, cada una vive en su subcarpeta, como `(business)/services/create`, `list`, `update` y `deactivate`; si sólo tiene una operación, sus archivos quedan directamente en el recurso. Las altas de cliente y empleado se agrupan en `(clients)/profiles/create` y `(employees)/profiles/create`, junto con las demás operaciones del perfil. Un archivo de rutas puede declarar varias rutas, pero todas deben pertenecer al mismo verbo HTTP y a la misma categoría operativa (por ejemplo, actualización de campos y activación mediante `PATCH`). La lógica de implementación reutilizada por más de una operación vive en `manage`; ese directorio no contiene endpoints independientes ni lógica de una sola operación. La implementación exclusiva vive en su operación. Los routers agregadores siguen el patrón `<scope>.<access>.routes.ts` (por ejemplo, `clients.private.routes.ts` y `business.public.routes.ts`) y conservan sus prefijos y paths externos. Flujo: Express parser → router raíz → auth/origen/rol → router agregador → router de operación → validador → controller → service → modelo de acceso a datos/Sequelize → respuesta. Los controladores async capturan errores y llaman `next(error)`; algunos validadores responden directamente. `model` en features suele ser funciones de consulta, no una clase Sequelize; entidades Sequelize están centralizadas en `global/db/model/tables`.

## 5. Middlewares, respuestas y errores

- `authMiddleware` (`global/middlewares/auth/auth.middleware.ts`): requiere `Authorization: Bearer `, verifica longitud/formato del JWT, valida firma usando el secreto inicializado en `global/config/env.config.ts` y comprueba `uuid`; asigna uuid/role/name/lastname a `req.userPayload`. Responde directamente al error (generalmente 401; formato 400) y traduce TokenExpiredError/JsonWebTokenError a `ERROR.AUTH.*`. La configuración ausente ya se detecta durante el arranque.
- `appOriginMiddleware` (`global/middlewares/appOrigin/appOrigin.Middleware.ts`): valida `x-app-origin` contra enum/lista, 403 `ERROR.ORIGIN.FORBIDDEN` si falta/no coincide y guarda valor en `req.appContext`. No inspecciona el HTTP `Origin`.
- `roleRequiredMiddleware`: requiere usuario autenticado y compara rol por igualdad; 401 `ERROR.AUTH.MISSING_USER` o 403 `ERROR.AUTH.ROLE_NOT_AUTHORIZED`.
- `globalErrorHandler`: si headers enviados delega a Express; luego resuelve Sequelize, Multer, `ERROR.*`, errores HTTP de librerías 4xx y fallback. Loguea status >=500.
- `global/middlewares/index.ts` reexporta auth, origen, rol, suscripción y error.

`ApiResponse<T>` y `createResponseHelper` producen `{success,result,message}`. Los errores usuales usan `success:false`, `result:{}`; hay excepciones documentadas debajo. Éxito suele HTTP 200; altas HTTP 201. Validadores que llaman `res.json` no pasan por el manejador global.

| Error detectado por middleware global | HTTP | Mensaje |
|---|---:|---|
| Sequelize UniqueConstraint | 409 | `ERROR.DATABASE.DUPLICATE_ENTRY` |
| Sequelize Validation | 400 | `ERROR.DATABASE.VALIDATION_FAILED` |
| Sequelize Connection | 503 | `ERROR.DATABASE.CONNECTION_LOST` |
| `MulterError` por archivo excesivo | 413 | `ERROR.MULTER.FILE_TOO_LARGE` |
| Otros `MulterError` | 400 | `ERROR.MULTER.INVALID_FILE` |
| App error cuyo mensaje empieza `ERROR.` | `err.status` o 500 | mensaje del error |
| Error de librería con status/statusCode 4xx | mismo status | `ERROR.REQUEST.INVALID` |
| Otros | 500 | `ERROR.INTERNAL_SERVER` |

`throwErrorHelper(message,status)` crea Error, adjunta status y lo lanza. `createResponseHelper(success,result,message)` construye el envelope.

## 6. Montaje de rutas, origen y roles

```text
Express
└── /api                         src/app.ts
    ├── /public                  src/router/router.ts
    │   ├── /auth /session /clients /employees
    └── /private                 authMiddleware antes de rutas privadas
        ├── /clients             origen CLIENT + rol client
        ├── /employees           origen BUSINESS + rol Employee
        └── /notifications       origen ADMIN, BUSINESS o CLIENT
```

| Enum | Valor exacto de `x-app-origin` |
|---|---|
| `AppOrigin.ADMIN` | `x-admin-web` |
| `AppOrigin.BUSINESS` | `x-business-app` |
| `AppOrigin.CLIENT` | `x-client-app` |

Roles `UserRole`: `BusinessAdmin=1`, `Employee=2`, `client=3`, `AppAdmin=4`.

| Grupo | Origen | Bearer | Restricción de rol del router |
|---|---|---|---|
| `/api/public/auth` y `/session` | Los tres valores | No | Para login, el service limita: ADMIN→AppAdmin; BUSINESS→BusinessAdmin/Employee; CLIENT→client. |
| `/api/public/clients` | `x-client-app` | No | Alta pública client. |
| `/api/public/employees` | `x-business-app` | No | Alta pública employee. |
| `/api/private/clients` | `x-client-app` | Sí | `user_role === client`. |
| `/api/private/employees` | `x-business-app` | Sí | `user_role === Employee`. |
| `/api/private/notifications` | Los tres | Sí | No agrega middleware de rol. |
| `/` | No requerido | No | Público. |

## 7. Catálogo completo de endpoints montados

En las rutas públicas debe enviarse `x-app-origin` según grupo. En las privadas son obligatorios `Authorization: Bearer <JWT>` y el origen/rol indicado. `User-Agent` no es requisito declarado; login/refresh y altas lo usan como dispositivo (con fallbacks). No hay hostname/base URL fijo en el repo. Para body JSON se usa el parser global; en rutas con avatar, parte opcional `user_avatar` multipart.

| Método y ruta completa | Headers | Body / query / params | Éxito esperado | Acceso |
|---|---|---|---|---|
| `GET /` | Ninguno | Sin parámetros | 200; `result.Headers` reproduce headers de request; `backend en linea`. | Público. |
| `POST /api/public/auth/login` | `x-app-origin` cualquiera de los 3; `User-Agent` opcional (fallback `unknown`) | JSON `{email,password}`; email válido y password 6–128 chars. | 200; `result.tokens={access_token,refresh_token}`; `SUCCESS.LOGIN.AUTHENTICATED`. | Público; rol de login depende del origen. |
| `POST /api/public/session/refresh` | `x-app-origin` cualquiera; `User-Agent` usado como dispositivo (fallback `unknown`) | JSON `{refresh_token:string no vacía}` | 200; `result.tokens={access_token,refresh_token}`; `SUCCESS.SESSION.REFRESHED`. | Público, sin access JWT; origen sólo pasa whitelist. |
| `DELETE /api/private/session/revoke` | Bearer; `x-app-origin` de admin, negocio o cliente | JSON `{refresh_token:string no vacía}` de la sesión a revocar. | 200; `result.revoked=true`; `SUCCESS.SESSION.REVOKED`. Invalida el refresh token; un access JWT ya emitido puede seguir vigente hasta su expiración (máximo 7 minutos). | Privado, disponible para todos los roles autenticados. |
| `GET /api/private/business/getBarbershopPrivateCode/:barbershop_id` | Bearer; `x-business-app` | `barbershop_id` positivo en la ruta. | 200; `result.barbershop={id,name,privateCode}`; `SUCCESS.BARBERSHOP.PRIVATE_CODE_RECOVERED`. | Privado BusinessAdmin; el ID debe pertenecer al admin autenticado. El código rota cuando un empleado se vincula. |
| `POST /api/private/business/rotateBarbershopPrivateCode/:barbershop_id` | Bearer; `x-business-app` | `barbershop_id` positivo en la ruta; sin body. | 200; `result.barbershop={id,name,privateCode}` con un código nuevo; `SUCCESS.BARBERSHOP.PRIVATE_CODE_ROTATED`. | Privado BusinessAdmin; el ID debe pertenecer al admin autenticado. Invalida el código/QR anterior. |
| `GET /api/private/business/barbershops` | Bearer; `x-business-app` | Sin query/body. | 200; `result.barbershops` contiene las barberías del admin con datos básicos, código público y estado; `SUCCESS.BARBERSHOPS.RECOVERED`. | Privado BusinessAdmin; nunca devuelve barberías de otro admin. |
| `GET /api/private/business/barbershops/:barbershop_id` | Bearer; `x-business-app` | ID positivo. | 200; `result.barbershop` incluye datos del perfil, horario y galería; `SUCCESS.BARBERSHOP.DETAIL_RECOVERED`. | Privado BusinessAdmin; no cambia el estado de activación. |
| `DELETE /api/private/business/barbershops/:barbershop_id` | Bearer; `x-business-app` | ID positivo; sin body. Primero deben estar desvinculados todos los empleados activos y dados de baja todos los servicios activos. | 200; `result={deleted:true,barbershopId}`; `SUCCESS.BARBERSHOP.DELETED`. 409 si aún hay empleados o servicios activos; 502 si Cloudinary no confirma la eliminación completa. | Privado BusinessAdmin; elimina definitivamente la barbería y, por las cascadas de base de datos, sus reservas, logs, horarios, vínculos y recursos asociados. Elimina antes todos los assets Cloudinary cuyo prefijo contiene el ID de la barbería; no borra el registro si falla la limpieza remota. |
| `POST /api/private/business/barbershops/:barbershop_id/services` | Bearer; `x-business-app` | JSON `{service_name,service_duration,price,service_icon}`; nombre 1–150 caracteres, duración `HH:mm:00` positiva en intervalos de 5 minutos, precio entre 0 y 99,999,999.99 con máximo 2 decimales, e identificador de icono de hasta 80 caracteres (no URL). | 201; `result.service={id,name,duration,price,icon,isActive}`; `SUCCESS.SERVICES.CREATED`. 403 si la cuota del plan se excede; 409 si el nombre ya existe en esa barbería. | Privado BusinessAdmin; barbería propia y plan activo. |
| `GET /api/private/business/barbershops/:barbershop_id/services` | Bearer; `x-business-app` | Query opcional `include_inactive=true|false`; por defecto sólo servicios activos. | 200; `result.services=[{id,name,duration,price,icon,isActive}]`; `SUCCESS.SERVICES.RECOVERED`. | Privado BusinessAdmin; barbería propia. |
| `PATCH /api/private/business/barbershops/:barbershop_id/services/:service_id` | Bearer; `x-business-app` | JSON parcial estricto con `service_name`, `service_duration`, `price` y/o `service_icon`; validaciones iguales a creación, icono también acepta `null`. | 200; `result.service`; `SUCCESS.SERVICES.UPDATED`. 409 `ERROR.SERVICE.HAS_RESERVATIONS` si el cambio alteraría datos de un servicio con reservas históricas. | Privado BusinessAdmin; sólo modifica un servicio de esa barbería. |
| `DELETE /api/private/business/barbershops/:barbershop_id/services/:service_id` | Bearer; `x-business-app` | IDs positivos; sin body. | 200; `result.service.isActive=false`; `SUCCESS.SERVICES.DEACTIVATED`. | Privado BusinessAdmin; baja lógica: conserva servicio y reservas; lo oculta del perfil público, nuevas reservas y cuota activa. |
| `PATCH /api/private/business/barbershops/:barbershop_id/services/:service_id/activate` | Bearer; `x-business-app` | IDs positivos; sin body. | 200; `result.service.isActive=true`; `SUCCESS.SERVICES.ACTIVATED`. 403 si el plan no permite recuperar la plaza. | Privado BusinessAdmin; reactivar vuelve a someter el servicio al límite del plan. |
| `GET /api/private/business/barbershops/:barbershop_id/employees` | Bearer; `x-business-app` | Query opcional `include_inactive=true|false`; por defecto sólo vínculos activos. | 200; `result.employees` incluye `employee_id`, estado, datos de usuario y servicios activos vinculados; `SUCCESS.EMPLOYEES.RECOVERED`. | Privado BusinessAdmin; sólo empleados de una barbería propia. |
| `GET /api/private/business/barbershops/:barbershop_id/reservations` | Bearer; `x-business-app` | Query opcional `startDate`, `endDate` (`YYYY-MM-DD`), `status` (1–4), `employeeId`, `page` (1+) y `limit` (1–100). Sin fechas consulta el día actual de Bogotá; fecha final sola consulta ese día. | 200; `result={reservations,pagination}` con cliente, empleado, servicio, estado, hora local y slots; `SUCCESS.RESERVATIONS.RECOVERED`. | Privado BusinessAdmin; barbería propia. |
| `PATCH /api/private/business/barbershops/:barbershop_id/reservations/:reservation_id/cancel` | Bearer; `x-business-app` | IDs positivos; sin body. | 200; `result.cancelled=true`; `SUCCESS.RESERVATION.CANCELLED`. 409 si la reserva ya no está pendiente; 404 si no pertenece a la barbería. | Privado BusinessAdmin; cambia únicamente reservas pendientes al estado existente `4=cancelled_by_barbershop`. |
| `GET /api/private/business/subscription` | Bearer; `x-business-app` | Sin parámetros. | 200; devuelve plan efectivo, estado, inicio/vencimiento y consumo de barberías, empleados, servicios y galería por barbería; `SUCCESS.SUBSCRIPTION.RECOVERED`. | Privado BusinessAdmin; la suscripción pertenece al admin y es compartida por sus barberías. Al vencer un plan pago, conserva los datos y pasa al plan gratuito. |
| `GET /api/private/business/subscription/history` | Bearer; `x-business-app` | Sin parámetros. | 200; `result.history` con cambios, periodos, actor, razón y tier; `SUCCESS.SUBSCRIPTION.HISTORY_RECOVERED`. | Privado BusinessAdmin; sólo historial del admin autenticado. |
| `GET /api/public/business/plans` | `x-business-app` | Sin parámetros. | 200; catálogo de planes, precios, cuotas y capacidades; `SUCCESS.SUBSCRIPTION.PLANS_RECOVERED`. | Público con origen de negocio. |
| `PATCH /api/private/business/barbershops/:barbershop_id` | Bearer; `x-business-app`; opcional multipart `barbershop_profile` y/o `barbershop_cover`. | JSON directo o wrapper `update_barbershop_data` con campos opcionales `barbershop_name`, `barbershop_phone`, `barbershop_address`, `barbershop_description`; multipart admite además `data` JSON string y los mismos archivos. Debe enviarse al menos un campo o archivo. Descripción `null`/vacía la limpia; imágenes JPEG/PNG/WebP hasta 5 MiB. | 200; `result={barbershop:{id,name,phone,address,description,profileUrl,coverUrl},cleanupPending}`; mensaje `SUCCESS.BARBERSHOP.UPDATED` o `WARNING.BARBERSHOP.UPDATED_IMAGE_CLEANUP_PENDING` si Cloudinary no logra borrar alguna imagen anterior. 400 para datos/archivos inválidos; 404 si no pertenece al admin. | Privado BusinessAdmin; actualiza sólo campos enviados. Las imágenes se suben a la carpeta `{id}_{slug}` del nombre actualizado; una imagen anterior se elimina sólo después del commit. Cambiar sólo el nombre conserva las URLs/assets actuales; los códigos y estado de activación no se editan aquí. |
| `PATCH /api/private/business/barbershops/:barbershop_id/gallery/:gallery_id` | Bearer; `x-business-app`. | JSON estricto `{gallery_caption:string|null}`; máximo 150 caracteres. Una cadena vacía limpia el caption y se almacena como `null`. | 200; `result.data={id,url,mediaType,caption,cleanupPending:false}`; `SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPDATED`. 400 para ID/caption inválidos; 404 si la barbería o el elemento no pertenece al admin. | Privado BusinessAdmin; modifica sólo el caption del elemento existente. |
| `PATCH /api/private/business/barbershops/:barbershop_id/gallery/:gallery_id/photos` | Bearer; `x-business-app`; multipart `gallery_file`. | Un JPEG/PNG/WebP de hasta 5 MiB. El elemento existente debe ser una foto. | 200; `result.data={id,url,mediaType,caption,cleanupPending}`; `SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPDATED` o `WARNING.BARBERSHOP_GALLERY.ASSET_CLEANUP_PENDING` si no pudo borrar el asset anterior. 409 si el tipo no coincide; 403 si no cumple el plan. | Privado BusinessAdmin; reemplaza la foto conservando el `gallery_id`. Carga el nuevo asset, actualiza la fila y elimina el anterior después del commit. El reemplazo no consume una plaza adicional de cuota. |
| `PATCH /api/private/business/barbershops/:barbershop_id/gallery/:gallery_id/videos` | Bearer; `x-business-app`; multipart `gallery_file`. | Un MP4/MOV/WebM de hasta 25 MiB. El elemento existente debe ser un video. | 200; `result.data={id,url,mediaType,caption,cleanupPending}`; `SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPDATED` o `WARNING.BARBERSHOP_GALLERY.ASSET_CLEANUP_PENDING`. 409 si el tipo no coincide; 403 si el plan no permite el video o su duración. | Privado BusinessAdmin; reemplaza el video conservando el `gallery_id`; valida la duración real reportada por Cloudinary. El reemplazo no consume una plaza adicional de cuota. |
| `DELETE /api/private/business/barbershops/:barbershop_id/gallery/:gallery_id` | Bearer; `x-business-app`. | IDs positivos en la ruta; sin body requerido. | 200; `result.data={deleted:true,cleanupPending}`; `SUCCESS.BARBERSHOP_GALLERY.MEDIA_DELETED` o `WARNING.BARBERSHOP_GALLERY.ASSET_CLEANUP_PENDING`. 404 si el elemento no pertenece a la barbería/admin. | Privado BusinessAdmin; elimina la fila y luego el asset de Cloudinary con el tipo correcto. |
| `DELETE /api/private/business/barbershops/:barbershop_id/employees/:employee_id` | Bearer; `x-business-app` | IDs positivos en la ruta; `employee_id` identifica el vínculo Employee. | 200; `result.removed=true`; `SUCCESS.EMPLOYEE.REMOVED`. 404 si no existe el vínculo o la barbería no pertenece al admin; 409 `ERROR.EMPLOYEE.PENDING_RESERVATIONS` si hay citas futuras pendientes. | Privado BusinessAdmin; desactiva el vínculo sin borrar la cuenta ni el historial. |
| `GET /api/private/business/barbershops/:barbershop_id/schedule` | Bearer; `x-business-app` | `barbershop_id` positivo en la ruta. | 200; `result.schedule=[{day_of_week,open_time,close_time}]`; horas `HH:mm`; `SUCCESS.BARBERSHOP.SCHEDULE_RECOVERED`. | Privado BusinessAdmin; devuelve solo el horario de una barbería propia. Días no incluidos están cerrados. |
| `PUT /api/private/business/barbershops/:barbershop_id/schedule` | Bearer; `x-business-app` | JSON `{schedule:[{day_of_week,open_time,close_time}]}`; día 0–6 (domingo–sábado), horas `HH:mm` de pared local, inicio anterior al cierre, ambos alineados a intervalos de 5 minutos, sin días repetidos. Lista completa semanal; los días omitidos quedan cerrados y lista vacía cierra todos los días. | 200; `result.schedule` contiene los días guardados normalizados a `HH:mm`; `SUCCESS.BARBERSHOP.SCHEDULE_SAVED`. 400 para datos inválidos. | Privado BusinessAdmin; reemplaza atómicamente el horario de esa barbería, sin afectar otras del mismo admin. Los valores se guardan en columnas `TIME` como `HH:mm:00`, sin conversión UTC. |
| `POST /api/public/clients/register` | `x-client-app`; UA opcional; opcional multipart `user_avatar` | `user_name`, `user_lastname`, `user_email`, `user_password`, `user_phone`; JSON directo o `data` (JSON string/objeto), wrapper opcional `create_client_data`. | 201; `result.tokens`; `SUCCESS.CLIENT.CREATED`. | Público, origen cliente. |
| `POST /api/public/employees/register` | `x-business-app`; UA opcional; opcional multipart `user_avatar` | Mismos campos base; el código reconoce wrapper `create_client_data`. | 201; `result.tokens`; `SUCCESS.CLIENT.CREATED`. | Público, origen negocio; crea User Employee, no perfil Employee. |
| `POST /api/private/clients/getBarbershopProfile` | Bearer; `x-client-app` | JSON `{barbershop_code:"AAA-000"}`, regex `^[A-Z]{3}-[0-9]{3}$`. | 200; `result.data={barbershop_info,calendar,services:[{id,name,icon,duration,price}],employees}`; `barbershop_info.gallery_media` contiene `{id,url,mediaType,caption}`; `icon` es nullable para servicios preexistentes; `SUCCESS.BARBERSHOPS.PROFILE_RECOVERED`. | Privado client (3); requiere barbería activa, plan pago vigente y servicios activos. |
| `GET /api/private/clients/getClientProfile` | Bearer; `x-client-app` | Sin body/query/params | 200; `result.profile={name,lastName,email,avatar,phone}`; `SUCCESS.CLIENT.PROFILE_RECOVERED`. | Privado client (3). |
| `POST /api/private/clients/createReservation` | Bearer; `x-client-app` | JSON `reservation_info`: barbería y servicio enteros positivos, empleado string, `reservation_datetime` con forma `YYYY-MM-DD HH:mm`. | 201; `result.isCreated` boolean; `SUCCESS.RESERVATION.CREATED`. Hora de pared Bogotá. | Privado client (3); exige barbería activa, suscripción activa del admin y tier de pago (>0), además de horario, empleado y servicio válidos. |
| `GET /api/private/clients/getBarbershops` | Bearer; `x-client-app` | Sin body/query/params | 200; `result.barbershops` array; `SUCCESS.BARBERSHOPS.RECOVERED`. | Privado client (3). |
| `GET /api/private/clients/getClientReservations` | Bearer; `x-client-app` | Query opcional `status_id` (1–4), `page`, `limit` (dígitos); defaults efectivos 1/1/20. | 200; `result={reservations:[...],pagination:{total_items,total_pages,current_page,limit}}`; `SUCCESS.RESERVATIONS.RECOVERED`. | Privado client (3). |
| `POST /api/private/clients/joinBarbershop` | Bearer; `x-client-app` | JSON `{barbershop_code:"AAA-000"}` | 200; `result.joined` boolean; `SUCCESS.BARBERSHOP.JOINED`. | Privado client (3). |
| `PATCH /api/private/clients/updateClientProfile` | Bearer; `x-client-app`; opcional multipart `user_avatar` | `data` JSON/objeto, wrapper `update-profile`, dentro `profile_info` con `name,lastName,phone,email` obligatorios; `currentPassword,newPassword` opcionales, pero ambos juntos. | 200; `result.updated` boolean; `SUCCESS.CLIENT.PROFILE_UPDATED`. | Privado client (3). |
| `PATCH /api/private/clients/updateReservation` | Bearer; `x-client-app` | JSON `reservation_info`: `reservation_id` positivo obligatorio; al menos otro campo opcional: `reservation_barbershop`, `reservation_datetime`, `reservation_employee`, `reservation_service`; si se envía `reservation_status`, debe ser `3`. | 200; `result.isUpdated` boolean; `SUCCESS.RESERVATION.UPDATED`; 409 `ERROR.RESERVATION.NOT_MODIFIABLE` si la reserva ya no está pendiente. | Privado client (3), reserva buscada por uuid autenticado. Reprogramar exige barbería activa, suscripción activa y tier de pago; cancelar sigue permitido aunque la barbería deje de ser reservable. |
| `POST /api/private/employees/linkEmployeeToBarbershop` | Bearer; `x-business-app` | JSON `{barbershop_private_code:string}`; regex `^[ABD-Z]-\d{3}-[0-9ABD-Z]{3}-\d[0-9ABD-Z][ABD-Z]-C\d+$`. | 200; `result.joined` boolean; `SUCCESS.BARBERSHOP.JOINED`. | Privado Employee (2). |
| `DELETE /api/private/employees/barbershops/:barbershop_id/me` | Bearer; `x-business-app` | `barbershop_id` positivo en la ruta. | 200; `result.unlinked=true`; `SUCCESS.EMPLOYEE.UNLINKED`. 404 si el empleado no está vinculado; 409 `ERROR.EMPLOYEE.PENDING_RESERVATIONS` si tiene citas futuras pendientes. | Privado Employee (2); solo desactiva el vínculo de la barbería indicada, preservando la cuenta y reservas históricas. |
| `GET /api/private/employees/getBarbershopServices` | Bearer; `x-business-app` | Sin body/query/params | 200; `result.barbershop_services=[{id,name}]`; mensaje actual `SUCCESS.RESERVATIONS.RECOVERED`. | Privado Employee (2). |
| `POST /api/private/employees/syncEmployeeServices` | Bearer; `x-business-app` | JSON `{service_ids:number[]}`; no vacío, positivos (no exige enteros). | 200; `result.Services_sync` boolean; `SUCCESS.EMPLOYEE_SERVICES.SYNCED`. | Privado Employee (2). |
| `GET /api/private/employees/getOnboardingStatus` | Bearer; `x-business-app` | Sin body/query/params | 200; `result={barbershopJoined,syncServices}`; `SUCCESS.EMPLOYEE.STATUS_RETRIEVED`. | Privado Employee (2). |
| `GET /api/private/employees/getEmployeeSchedule` | Bearer; `x-business-app` | Query opcional fechas `YYYY-MM-DD`, `status` 1–4, `page`/`limit` enteros ≥1. Defaults status 1/page 1/limit 20. | 200; `result={reservations,pagination}`; reservas con datetime, slots, statusId, client/service; `SUCCESS.EMPLOYEE_AGENDA.FETCHED`. | Privado Employee (2). |
| `POST /api/private/notifications/registerPushToken` | Bearer; origen cualquiera de los tres | Validator declara `pushTokenData.push_token` + `device_type`; controller consume `pushTokenData.token` + `deviceType`. | Si pasa, 200; `result:{}`; `SUCCESS.TOKEN.REGISTERED`. | Privado, sin rol restringido por este router. |

**Shapes de salida:** el perfil de barbería incluye datos básicos, galería, calendario de 21 días, servicios, empleados y skills; el calendario etiqueta reservas propias y sólo para ellas agrega `service_info`. Reservas de cliente contienen fecha local, estado, barbería/servicio/empleado y paginación. Agenda de empleado transforma cliente y servicio. Auth devuelve access JWT de 7 minutos y refresh token rotatorio como `<rt_id>.<secret>`; la BD guarda SHA-256 del secreto y su expiración es de 30 días.

## 8. Inventario y explicación de features

Las carpetas entre paréntesis son nombres reales. Las capas ausentes se indican; no se presuponen.

### `(global)`

#### `sessions/login`
- `auth.route.ts`: `POST /login`.
- `validator/auth.validator.ts`: valida email y password de 6–128.
- `controller/auth.controller.ts`: lee email/password, origen y User-Agent; devuelve tokens.
- `service/auth.service.ts`: calcula una vez al cargar el módulo un hash falso bcrypt de costo 12; compara la contraseña real o el hash falso antes de validar el mapa origen/rol, luego genera JWT y persiste refresh.
- `model/auth.model.ts`: `User.findOne` por `user_email`.
- `types/auth.types.ts`: `authDTO` con email/password.

#### `sessions/refresh`
- Route `POST /refresh`; validator exige refresh token no vacío; controller extrae token/UA y responde.
- Service emite un secreto aleatorio de 32 bytes, persiste su hash SHA-256, consulta por `rt_id`, valida expiración y compara el hash con `timingSafeEqual`; rota el secreto y firma JWT 7m. Vigencia refresh: 30 días.
- Model consulta token activo por id, obtiene usuario, hace compare-and-replace del hash durante la rotación o upsert por usuario/device en el login.
- Types: DTO/respuesta y estructuras de token/usuario.

#### `sessions/revoke`
- Route `DELETE /revoke`, montada bajo `/api/private/session` y protegida por JWT; acepta los tres orígenes y todos los roles autenticados.
- Validator exige `refresh_token`; service verifica que el token tenga formato correcto, corresponda al usuario del access JWT y su secreto coincida con el hash guardado.
- Model elimina sólo esa fila usando `rt_id`, `rt_user` y el hash previo como condición atómica. No revoca otras sesiones del usuario.
- El access JWT actual permanece utilizable hasta que expire, como máximo en 7 minutos.

#### `notifications` (registro de push token, implementación directa)
- Route `POST /registerPushToken` bajo private notifications.
- Validator intenta validar token y tipo de dispositivo.
- Controller extrae UUID, token y device type de body.
- Service delega; model llama `NotificationToken.upsert`.
- Types: enum `ios|android|web`, DTO en camelCase.

#### `users` (utilidad, sin endpoint propio)
- `index.ts` exporta schema/service/DTO.
- `schema/create_user.schema.ts`: nombre/apellido trim 2–128, email, password 6–128, teléfono 7–15 con dígitos/`+`.
- `types/create_user.types.ts`: datos `user_*`, rol, uuid opcional, avatar.
- Service genera UUID, hash bcrypt 12, obtiene URL de `file.path`, rechaza email existente y acepta una transacción opcional.
- Model hace `User.findOrCreate` por email con transacción opcional. Sin route/controller; compartido por altas client/employee/admin.

### `(clients)`

`clients.public.routes.ts` monta alta; `clients.private.routes.ts` agrega ocho subrouters.

| Feature | Controller / service | Model, validator, types y route |
|---|---|---|
| `profiles/create` | Controller extrae JSON multipart/wrapper, origen/UA/avatar, responde tokens y limpia Cloudinary ante error. Service crea User rol client y fila Client en una transacción, luego autentica. | Model `insertClient(uuid, transaction)`; validator aplica schema común y limpia archivo en error; types reutilizados de create_user; route POST `/` con Multer `user_avatar`. |
| `profiles/get` | Controller toma uuid JWT; service da 404 si falta y mapea name/lastName/email/avatar/phone. | Model consulta User por uuid y atributos perfil; types de respuesta persistida/salida; sin validator; GET `/`. |
| `barbershops/list` | Controller uuid→lista; service pasa llamada. | Model barberías activas relacionadas por BarbershopByClient; sin validator/types propios; GET `/`. |
| `barbershops/profile` | Controller body code + uuid; service arma perfil, servicios, staff y calendario 21 días desde lunes Bogotá; separa reservas propias. | Model eager-load barbería activa, Schedule, Gallery con tipo y caption, servicios, Employee activo, skills y reservas status 1 del rango; conserva `gallery` como URLs y agrega `gallery_media` con id/url/tipo/caption; validator regex AAA-000; POST `/`. |
| `reservations/create` | Controller lee `reservation_info`; service abre transacción, bloquea la fila del empleado, valida fecha Bogotá, slots de 5 min, horario, existencia, employee-service y solapamiento, e inserta dentro de la misma transacción. | Model bloquea el empleado antes de leer reservas y carga horario/servicio/barbería y relación de servicio dentro de la transacción; validator body Zod; types `ICreateReservationData`; POST `/`. |
| `reservations/list` | Controller parsea query y defaults; service status default 1, orden ASC para status 1 y DESC en otros, paginación/map output. | Model `findAndCountAll` y relaciones Status/Barbershop/Service/Employee/User; validator status 1–4 y page/limit dígitos; types response/filtros; GET `/`. |
| `barbershops/join` | Controller UUID/code; service traduce no encontrada a 404 y repetida a 409. | Model busca barbería y `findOrCreate` BXC; validator regex AAA-000; DTO con code y uuid; POST `/`. |
| `profiles/update` | Controller extrae uuid/data `update-profile`; service valida password actual, hash nuevo, actualiza avatar y borra Cloudinary anterior; limpia nuevo avatar al fallar service. | Model busca/actualiza User; validator requiere todos los campos base y ambas contraseñas juntas; types `profile_info`; PATCH `/` con Multer avatar. |
| `reservations/update` | Controller uuid + `reservation_info`; service bloquea la reserva dentro de una transacción, permite cancelar sólo con status 3 mientras está pendiente y reprograma con lock del empleado y validación de solapes. | Model carga/bloquea reserva por id+cliente, bloquea el empleado destino y carga validación dentro de la transacción; validator permite status literal 3; reservas no pendientes responden 409 `ERROR.RESERVATION.NOT_MODIFIABLE`; PATCH `/`. |

### `(employees)`

`employees.public.routes.ts` monta registro. `employees.private.routes.ts` monta link, desvinculación propia, servicios, sync, onboarding y agenda.

| Feature | Controller / service | Model, validator, types y route |
|---|---|---|
| `profiles/create` | Controller extrae data/avatar y emite tokens; service crea User rol Employee y ejecuta auth; no crea Employee profile. | Usa `create_user`; validator reutiliza schema y wrapper `create_client_data`; no tipos/model propios; POST `/` con Multer. |
| `barbershops/link` | Controller UUID + código; middleware valida el cupo de empleados del plan compartido del admin y el service repite la verificación bajo transacción antes de enlazar o reactivar el vínculo Employee y rotar el código privado. | Model lee Barbería, crea o reactiva Employee y actualiza código; validator regex privada; sin types propios; POST `/`. |
| `barbershops/unlink` | El empleado autenticado identifica la barbería; el service desactiva únicamente su vínculo tras bloquear la fila y comprobar que no tenga citas futuras pendientes. | Model localiza el vínculo activo por UUID+barbería; la cuenta y las reservas históricas se conservan; DELETE `/barbershops/:barbershop_id/me`. |
| `services/list_by_barbershop` | Controller obtiene UUID; service proyecta `{id,name}`. | Model localiza empleado activo y servicios de barbería; types `IBarbershopService`/`IServiceOutput`; sin validator; GET `/`. |
| `services/sync` | Controller recibe `service_ids`; service valida pertenencia a barbería y sincroniza. | Model obtiene empleado, cuenta IDs válidos, borra anteriores y bulk-create; validator array no vacío de positivos; sin types propios; POST `/`. |
| `profiles/onboarding_status` | Controller UUID; service calcula `barbershopJoined` y `syncServices`. | Model busca empleado activo y cuenta skills; no validator/types. GET `/`. Comparte el recurso `profiles` con `create`. |
| `schedule` | Controller convierte query; service resuelve fechas Bogotá, paginación y shape de agenda. | Model consulta reservas con usuario cliente y servicio; validator fechas/status/page/limit; types de filtros; GET `/`; archivos directamente bajo `schedule`. |
| `reservations` (cancelación) | Controller toma UUID/param; service busca empleado, reserva pendiente y aplica corte de 30 min antes de cambiar status a 4. | Model consulta empleado/reserva y actualiza; validator valida `reservation_id`; DELETE `/cancelReservation/:reservation_id`, montado en `employees.private.routes.ts`. Es la única operación del recurso para este rol, por eso no crea una carpeta de operación adicional. |

### `(business)`

- `admins`: el router de registro declara POST `/` (avatar+validator+controller) y se monta en `/register`; controller usa wrapper `create_admin_data`, responde 201 tokens. Validator extiende schema user con `admin_phone_alt` opcional/null. Service crea User, Admin y la suscripción Inicial/Prueba del admin en una transacción, luego autentica; model inserta Admin; types extienden createUserDTO.
- `barbershops/create`: route multipart, middleware valida el máximo de barberías del plan del admin antes de procesar uploads; el service vuelve a comprobar el límite bajo bloqueo transaccional y crea códigos y barbería inactiva. Guarda las imágenes temporalmente en disco y, cuando ya conoce ID y nombre normalizado, las sube a `barbernow/barbershops/{id}_{slug}/profile/profile_picture` y `/profile/cover`; si falla la subida o actualización, elimina los assets remotos y la barbería incompleta. Todas las barberías del admin comparten su suscripción.
- `barbershops/update`: PATCH de barbería propia. Valida datos parciales y archivos opcionales; bloquea la fila durante la actualización transaccional. Cuando se reemplazan perfil o portada, primero sube el nuevo asset a Cloudinary usando el slug actualizado, guarda la nueva URL y confirma la transacción; después elimina el asset anterior. Si la escritura falla, revierte y limpia los assets nuevos. Si falla la limpieza posterior al commit, devuelve una advertencia explícita en `cleanupPending`; sin archivo nuevo conserva la URL existente, incluso si cambia el nombre.
- `gallery/create`, `gallery/update` y `gallery/delete`: las rutas POST crean medios, PATCH actualiza caption o reemplaza el asset y DELETE elimina el elemento; los archivos agrupan rutas por verbo/categoría. Controller/model/service/types/validator están en `gallery/manage` porque create/update/delete reutilizan validación de propiedad, persistencia y limpieza Cloudinary. Las cargas nuevas comprueban cuota; los reemplazos no suman una plaza y, para video, vuelven a verificar la duración real reportada por Cloudinary. Acepta JPEG/PNG/WebP (5 MiB) y MP4/MOV/WebM (25 MiB), exige coincidencia extensión/MIME y restringe los formatos detectados por Cloudinary. El storage transmite con `pipeline` a `barbernow/barbershops/{id}_{slug}/gallery/pictures` o `/gallery/video`, con transformaciones y límite 1080×1080. En reemplazo, actualiza la fila en transacción y elimina el asset anterior después del commit; en eliminación, confirma la baja de la fila antes de limpiar el asset. Fallos de limpieza se informan en `cleanupPending`. La galería pública conserva `gallery` (array URL) y `gallery_media` incluye id, URL, tipo y caption.
- `services/create`, `services/list`, `services/update` y `services/deactivate`: se usa `list` para colecciones, `update` para cambios/activación y `deactivate` para la baja lógica (aunque el contrato externo use DELETE). `services/manage` contiene únicamente el controller/model/service/validator que comparten list/update/deactivate; create conserva su implementación propia. Un route file puede incluir varias rutas PATCH de una misma categoría, como editar y activar. Crear valida nombre, duración compatible con slots de reservas, precio e identificador de icono y repite propiedad/cuota dentro de una transacción. La administración lista, edita, desactiva lógicamente y reactiva servicios; cambios que alteren un servicio con reservas históricas se rechazan. La baja lógica preserva la fila y reservas; sólo servicios activos se muestran públicamente, se aceptan para nuevas reservas y consumen cuota.
- `employees/unlink`: permite al administrador retirar un vínculo de empleado de su barbería. Solo desactiva `employee_is_active`; rechaza la operación con 409 si existen reservas futuras pendientes y conserva la cuenta, los servicios asignados y el historial de reservas. El empleado también puede desvincularse por su endpoint propio bajo `employees/barbershops/unlink`; se usa `unlink` para ambas acciones porque terminan el vínculo.
- `barbershops/schedule/get` y `barbershops/schedule/update`: GET consulta y PUT reemplaza el horario semanal de una barbería propia. Sus controller/model/service/types/validator compartidos están en `schedule/manage` y son usados por ambas operaciones. Cada cambio usa la fila de esa barbería como lock y guarda `TIME` en hora local (`HH:mm:00`), consistente con las reservas que usan `America/Bogota`; domingo es 0 y sábado 6, igual que Day.js. Cada barbería tiene registros independientes aunque compartan admin. El horario de empleado vive bajo `(employees)/schedule` porque representa su agenda personal, no el horario de apertura de la barbería.
- `barbershops/get_owned`: GET lista y detalle valida propiedad por el admin autenticado. El detalle agrega horario y metadatos de galería para administrar cada barbería de forma independiente.
- `reservations/list` y `reservations/cancel`: `reservations/manage` contiene la implementación compartida; GET lista reservas de una barbería propia con filtros de fechas/status/empleado y paginación; PATCH sólo cancela reservas status 1 mediante una actualización condicional a status 4, sin borrar historial. Clientes y empleados tienen rutas/implementaciones propias porque cambian los permisos y reglas del caso de uso; el empleado sólo puede cancelar su reserva y el cliente puede consultar/reprogramar las propias.
- `employees/list_by_barbershop`: lista empleados vinculados, activos por defecto y con datos de usuario/servicios activos; `include_inactive=true` permite ver vínculos desactivados.
- `subscriptions`: `subscriptions/manage` contiene el controller/model/service compartido entre la consulta privada de plan/historial y el catálogo público; las rutas quedan en el recurso porque son dos agregadores de acceso distintos. `/api/public/business/plans` devuelve el catálogo. Las fechas manuales viven en `active_subscriptions`; al vencer un plan pago, la tarea horaria registra el evento y vuelve a tier 0 sin eliminar recursos. La asignación/renovación manual por superadmin queda para el siguiente bloque de endpoints.
- `barbershops/get_private_code`: GET `/:barbershop_id`; valida ID positivo y devuelve `{id,name,privateCode}` sólo cuando esa barbería pertenece al BusinessAdmin autenticado.
- `barbershops/rotate_private_code`: POST `/:barbershop_id`; valida propiedad, bloquea la barbería dentro de una transacción, genera un código con reintento ante colisión y reemplaza el anterior.
- `business.private.routes.ts`: monta altas/edición/listado de barberías, servicios y empleados, reservas, suscripciones, consulta/rotación del código privado, galería y horario; `features.private.routes.ts` restringe el subrouter a `x-business-app` y `BusinessAdmin`.

## 9. Archivos globales y de entrada

### Routers y arranque

- `src\app.ts`: CORS, JSON parser, asociaciones, conexión, health check, `/api`, middleware global y listen (detalle sección 3).
- `src\index.ts`: llama `app(Number(PORT))` y programa cron 2 segundos después, sin await.
- `src\router\router.ts`: monta `/public` y `/private`; todo `/private` pasa `authMiddleware` antes de las rutas. Bloque comentado `API_ROUTES` no participa en runtime y no equivale al mapa actual.
- `src\features\features.public.routes.ts`: auth/session/client/employee/business; aplica appOrigin por grupo.
- `src\features\features.private.routes.ts`: rutas privadas client/employee/notification con origen y roles indicados; importa `authMiddleware` sin usarlo porque se aplica en router raíz.

### Tipos, helpers y middlewares

- `global/types/global-types.ts`: augmentación Express `Request.appContext`/`userPayload`; enums `UserRole`, `AppOrigin`; `ApiResponse<T>` y `tokenPayload`. Este último declara `user_role` como `UserRole.client`, aunque el auth firma usuarios de varios roles.
- `global/helpers/index.ts`: barrel de helpers.
- `global/helpers/error/error.helper.ts`: `throwErrorHelper(message,status)` crea Error y adjunta status.
- `global/helpers/response/api.response.helper.ts`: `createResponseHelper` construye envelope.
- `global/middlewares/index.ts`: barrel de auth/origin/role/suscripción/error.
- `global/middlewares/auth/auth.middleware.ts`: Bearer y verificación JWT, crea contexto de usuario.
- `global/middlewares/appOrigin/appOrigin.Middleware.ts`: whitelist `x-app-origin`, asigna contexto.
- `global/middlewares/roleRequired/roleRequired.middleware.ts`: rol exacto.
- `global/middlewares/subscriptionLimit/subscriptionLimit.middleware.ts`: valida capacidad del plan vigente del admin; incluye resolutores para el admin autenticado, una barbería propia (comprueba propiedad) y el vínculo de empleados; sirve para barberías, empleados, servicios y medios de galería. `subscription.helper.ts` bloquea sólo la fila de suscripción del admin con `FOR UPDATE`, lee el tier por PK sin bloquearlo y usa lecturas `FOR SHARE` de los recursos al contar dentro de transacciones. El middleware sigue siendo una prevalidación; los servicios repiten la comprobación bajo transacción. El endpoint de video precomprueba cupo y confirma la duración verificada por Cloudinary en el service transaccional.
- `global/middlewares/errorHandler/errorHandler.middleware.ts`: resolución, status, envelope y logging.

### Librerías compartidas y cron

- `global/lib/dayjs/index.ts`: plugins duration/isBetween/customParseFormat/utc/timezone; locale español y zona predeterminada `America/Bogota`.
- `global/lib/multer/index.ts`: Cloudinary se configura al importar; los avatares de clientes, empleados y administradores de negocio van a `barbernow/user_profile-pictures/` sin subcarpetas. Las imágenes de creación de barbería se guardan temporalmente en disco, con límite 5 MiB y filtro MIME/extensión, y se suben a su carpeta con ID/nombre una vez creado el registro.
- `global/lib/multer/gallery-upload.ts`: transmite archivos de galería con `pipeline` directamente a Cloudinary sin almacenarlos completos en memoria; fija límites por tipo, transformaciones de compresión y destinos `gallery/pictures` o `gallery/video`.
- `global/lib/cloudinary/barbershop-profile-image.ts`: centraliza destinos, dimensiones y transformaciones Cloudinary de perfil/portada, además de extraer `public_id` y eliminar imágenes de barbería; reutilizado por creación y edición.
- `global/lib/cloudinary/cloudinary-folders.ts`: centraliza rutas; normaliza el nombre de barbería a un slug estable para el path y conserva el ID como parte del nombre de la carpeta.

La nueva estructura aplica a las cargas nuevas. Los assets históricos conservan sus URLs y carpetas actuales; no se renombraron ni migraron automáticamente.
- `global/cron/start/start.cron.ts`: inicia job horario; declara diario pero llamada comentada.
- `global/cron/tasks/index.ts`: reexporta tarea horaria.
- `global/cron/tasks/hourly/hourly.tasks.ts`: completa reservas pendientes vencidas.
- `global/cron/tasks/hourly/expire_subscriptions.task.ts`: bloquea planes pagos vencidos, escribe historial y devuelve la suscripción al tier 0 sin borrar barberías, servicios, empleados o galería.
- `global/cron/tasks/daily/daily.tasks.ts`: vacío.

### Base de datos

- `global/db/config/db-config.ts`: crea pool Sequelize MySQL y lee variables DB.
- `global/db/model/index.ts`: importa/reexporta modelos y `setupAssociations`.
- `global/db/model/relationships/relationships.model.ts`: define asociaciones listadas abajo.
- `global/db/model/tables/<entidad>/*.model.ts`: entidad Sequelize por tabla; `types/*.types.ts` acompaña atributos TypeScript.

## 10. Modelos Sequelize y atributos

Los tipos siguientes son los `DataTypes` declarados; NN = `allowNull:false`, AI = `autoIncrement`. Todos configuran `timestamps:false`. Las definiciones revisadas no incluyen `references` explícitos; los enlaces se expresan mediante asociaciones Sequelize. Son inferencias del código, no inspección del schema físico.

| Modelo / tabla | Atributos definidos |
|---|---|
| `User` / `users` | `uuid` STRING(36) PK; `user_role` INTEGER NN; `user_name`, `user_lastname` STRING(100) NN; `user_email` STRING(150) NN unique; `user_phone` STRING(20) NN unique; `user_password` STRING(255) NN; `user_avatar` STRING(255) nullable. |
| `Role` / `role` | `role_id` INTEGER PK AI; `role_name` STRING(100) NN unique. |
| `Admin` / `admins` | `admin_id` INTEGER PK AI; `admin_user` STRING(36) NN unique; `admin_phone_alt` STRING(20) nullable. |
| `Client` / `clients` | `client_id` INTEGER PK AI; `client_user` STRING(36) NN unique. |
| `Barbershop` / `barbershops` | `barbershop_id` INTEGER PK AI; `barbershop_admin` INTEGER NN; `barbershop_name` STRING(150) NN; `barbershop_phone` STRING(20) NN; `barbershop_code` STRING(50) NN unique; `barbershop_private_code` STRING(50) NN unique; `barbershop_address` STRING(200) NN; `barbershop_description` STRING(500) nullable; `barbershop_cover_url`, `barbershop_profile_url` STRING(255) nullable; `barbershop_is_active` BOOLEAN NN default false. El tier no se almacena en esta tabla. |
| `SubTier` / `sub_tiers` | `sub_tier_id` TINYINT PK manual (0–3); `sub_tier_name` STRING(50) NN unique; `sub_tier_price` DECIMAL(10,2) NN; máximos NN para barberías/admin, fotos, videos, empleados y servicios; duración máxima de videos de galería y portada; permiso de video para portada. Catálogo de límites y precios mensuales en COP. |
| `ActiveSubscription` / `active_subscriptions` | `active_subscription_id` INTEGER PK AI; `active_subscription_admin` INTEGER NN unique; `active_subscription_tier` TINYINT NN; `active_subscription_is_active` BOOLEAN NN default true; `active_subscription_started_at` DATE NN default NOW; `active_subscription_expires_at` DATE nullable. Representa la suscripción compartida por todas las barberías del admin y permite periodos manuales. |
| `SubscriptionHistory` / `subscription_history` | `subscription_history_id` INTEGER PK AI; admin/tier NN; `subscription_history_action` STRING(24) NN; inicio NN y vencimiento nullable; actor UUID y razón nullable; fecha de creación NN. Registra asignación inicial, cambios y vencimientos sin sobrescribir el historial anterior. |
| `BarbershopByClient` / `barbershops_by_client` | `bxc_id` INTEGER PK AI; `bxc_barbershop` INTEGER NN; `bxc_client` STRING(36) NN. |
| `BarbershopGallery` / `barbershop_gallery` | `gallery_id` INTEGER PK AI; `gallery_barbershop` INTEGER NN; `gallery_url` STRING(255) NN; `gallery_media_type` ENUM(`photo`,`video`) NN default `photo`; `gallery_caption` STRING(150) nullable; `gallery_created_at` DATE default NOW. |
| `Employee` / `employees` | `employee_id` INTEGER PK AI; `employee_barbershop` INTEGER NN; `employee_user` STRING(36) NN; `employee_is_active` BOOLEAN NN default true. |
| `Schedule` / `schedule` | `schedule_id` INTEGER PK AI; `schedule_barbershop` INTEGER NN; `schedule_day_of_week` INTEGER NN (0=domingo, 1=lunes, ..., 6=sábado); `schedule_open_time`, `schedule_close_time` TIME NN. Índice único por barbería+día; las horas son locales de barbería y se guardan como `HH:mm:00`, no como instantes UTC. |
| `ServiceByBarbershop` / `services_by_barbershop` | `sxb_id` INTEGER PK AI; `sxb_barbershop` INTEGER NN; `sxb_service_name` STRING(150) NN; `sxb_service_icon` STRING(80) nullable; `sxb_service_duration` TIME NN; `sxb_price` DECIMAL(10,2) NN default 0.0; `sxb_is_active` BOOLEAN NN default true. La desactivación es lógica para conservar reservas históricas. |
| `ServiceByEmployee` / `services_by_employees` | `sxe_id` INTEGER PK AI; `sxe_employee` INTEGER NN; `sxe_service` INTEGER NN. |
| `Reservation` / `reservations` | `reservation_id` INTEGER PK AI; `reservation_client` STRING(36) NN; `reservation_employee`, `reservation_service`, `reservation_barbershop`, `reservation_status` INTEGER NN; `reservation_datetime` DATE NN; `reservation_start_slot`, `reservation_occupied_slots` INTEGER NN; `reservation_created_at` DATE default NOW. |
| `Status` / `status` | `status_id` INTEGER PK AI; `status` STRING(100) NN unique. |
| `ActionCode` / `action_codes` | `action_code_id` INTEGER PK AI; `action_code` STRING(100) NN unique. |
| `Log` / `log` | `log_id` INTEGER PK AI; `log_barbershop` INTEGER NN; `log_user` STRING(36) NN; `log_action_code` INTEGER NN; `log_description` STRING(255) nullable; `log_created_at` DATE default NOW. |
| `RefreshToken` / `refresh_tokens` | `rt_id` INTEGER PK AI; `rt_user` STRING(36) NN; `rt_token` STRING(512) NN; `rt_device` STRING(255) NN; `rt_expires_at` DATE NN; `rt_created_at` DATE default NOW. |
| `NotificationToken` / `notification_tokens` | `nt_id` INTEGER PK AI; `nt_user` STRING(36) NN; `nt_token` STRING(512) NN unique; `nt_device_type` ENUM(`android`,`ios`,`web`) NN; `nt_created_at`, `nt_updated_at` DATE default NOW. |
| `NotificationPreference` / `notification_preferences` | `np_id` INTEGER PK AI; `np_user` STRING(36) NN unique; `np_push`, `np_email` BOOLEAN NN default true; `np_sms`, `np_whatsapp` BOOLEAN NN default false; `np_created_at`, `np_updated_at` DATE default NOW. |

## 11. Relaciones Sequelize configuradas

Relaciones visibles en `setupAssociations()`:

- Role `hasMany` User por `user_role`; User `belongsTo` Role (alias `Role`).
- User `hasOne` Admin (`AdminProfile`) y Client (`ClientProfile`); ambos perfiles `belongsTo` User (`User`).
- Admin `hasMany` Barbershop (`ManagedBarbershops`) y `hasOne` ActiveSubscription (`ActiveSubscription`); Barbershop `belongsTo` Admin (`Admin`).
- ActiveSubscription `belongsTo` Admin (`Admin`) y SubTier (`SubTier`); SubTier `hasMany` ActiveSubscription (`ActiveSubscriptions`). El tier de una barbería se obtiene por `Barbershop → Admin → ActiveSubscription → SubTier`.
- Admin, SubTier y User se relacionan con SubscriptionHistory mediante aliases `SubscriptionHistory`, `SubTier` y `Actor`, respectivamente.
- Barbershop `hasMany` Gallery (`Gallery`), BXC (`BarbershopClients`), Employee (`Employees`), Schedule (`Schedules`), ServiceByBarbershop (`BarbershopServices`) y Reservation (`BarbershopReservations`).
- Gallery/Schedule/ServiceByBarbershop/Employee/Reservation pertenecen a Barbería mediante sus FK; alias según asociaciones: `Barbershop`, salvo cuando no se especifica alias.
- User `hasMany` BXC (`VisitedBarbershops`); BXC `belongsTo` User como `Client`.
- User `hasMany` Employee (`EmployeeProfiles`); Employee `belongsTo` User como `User`; Employee `belongsTo` Barbershop (`Barbershop`).
- Employee `hasMany` ServiceByEmployee (`EmployeeServices`) y Reservation (`Reservations`). ServiceByEmployee `belongsTo` Employee.
- ServiceByBarbershop `hasMany` ServiceByEmployee (`Providers`); join `belongsTo` servicio con alias `ServiceDetails`.
- User `hasMany` Reservation (`UserReservations`); Reservation `belongsTo` User como `Client`.
- Reservation `belongsTo` Employee (`Employee`), ServiceByBarbershop (`ServiceDetails`), Barbershop (`Barbershop`) y Status (`Status`). Status `hasMany` Reservation.
- Barbershop/User `hasMany` Log (alias `Logs`); ActionCode `hasMany` Log; Log `belongsTo` ActionCode (`Action`).
- User `hasMany` RefreshToken (`RefreshTokens`) y NotificationToken (`NotificationTokens`); ambos tokens pertenecen a User (`User`).
- User `hasOne` NotificationPreference (`NotificationPreferences`); preference `belongsTo` User (`User`).

Las relaciones de varios a varios se representan mediante tablas/entidades join (`BarbershopByClient`, `ServiceByEmployee`); no hay `belongsToMany` en este archivo.

## 12. Convenciones

- **Dominios y capas:** grupos entre paréntesis `(clients)`, `(employees)`, `(global)`, `(business)` y `(super_admin)`; las features se agrupan como `(rol)/<recurso>`. Si hay varias operaciones, se usa una carpeta por operación; una operación única puede quedar directamente bajo el recurso. Capas: `controller`, `model`, `service`, `types`, `validator` y `schema`.
- **Código compartido:** `manage` se reserva para archivos de implementación reutilizados por al menos dos operaciones del mismo recurso. Se admiten allí las capas compartidas (controller/model/service/types/validator), pero no routers ni una implementación exclusiva. Si sólo una operación usa una capa, vive dentro de su carpeta de operación. Ejemplos: `gallery/manage` para create/update/delete, `reservations/manage` para list/cancel, `services/manage` para list/update/deactivate, `barbershops/schedule/manage` para get/update y `subscriptions/manage` para catálogo/plan/historial.
- **Nombre de operaciones:** CRUD usa `create`, `list` para colecciones, `get` para un recurso/detalle, `update` y `delete` sólo para bajas físicas. Para cambios de estado se prefiere el verbo de negocio (`deactivate`, `activate`); las acciones específicas usan verbos claros (`link`, `unlink`, `sync`, `rotate`, `cancel`). Calificadores como `owned` o `by_barbershop` indican alcance o propiedad. No se fuerza el mismo árbol CRUD a recursos con casos de uso diferentes.
- **Rutas por archivo:** un `*.route.ts` declara un solo verbo HTTP. Puede incluir varias rutas de ese verbo cuando forman una misma categoría, como las variantes de actualización de galería o la edición/activación de servicios por PATCH; las acciones de otro verbo van a otro archivo. El orden de middlewares es contractual: el agregador mantiene origen/rol, y cada route file conserva upload, validación y controller en su orden.
- **Nombres de archivos internos:** se conservan nombres descriptivos completos `snake_case`, incluyendo operación/recurso cuando ayuda a localizar la implementación (`list_client_reservations.route.ts`); no se reemplazan por nombres genéricos como `route.ts` o `controller.ts`. Los sufijos identifican capa: `.route.ts`, `.controller.ts`, `.service.ts`, `.model.ts`, `.validator.ts`, `.types.ts`, `.schema.ts`. Utilidades tienen sufijo específico, por ejemplo `.utils.ts`.
- **Agregadores:** `<scope>.<access>.routes.ts`, donde access es `public` o `private`, por ejemplo `features.public.routes.ts`, `clients.private.routes.ts` y `business.public.routes.ts`.
- **Variables/funciones:** usualmente `camelCase`; DTO/columnas y parte de variables usan `snake_case`; constantes de límites/defaults en `UPPER_SNAKE_CASE` (`MAX_FILE_SIZE`, `DEFAULT_LIMIT`).
- **Tipos:** interfaces suelen llevar `I` + PascalCase; algunos DTO no (`authDTO`, `createUserDTO`, `joinClientToBarbershopByCodeDTO`).
- **Modelos:** exports de instancia Sequelize en PascalCase (`User`, `Reservation`), no clases propias; tablas/campos en snake_case con prefijos de dominio (`reservation_`, `sxb_`, `sxe_`, `bxc_`, `subscription_history_`).
- **Rutas externas:** se conservan los paths camelCase existentes (`/getClientProfile`, `/linkEmployeeToBarbershop`); la organización física no define ni altera el contrato HTTP. La acción `getBarbershopProfile` sigue siendo POST por compatibilidad. Capitalización de roles no uniforme (`BusinessAdmin`, `Employee`, `client`, `AppAdmin`).
- **Mensajes:** literales en mayúsculas con puntos `ERROR.*` y `SUCCESS.*`; no hay enum/catálogo central. Respuestas usan `{success,result,message}`; éxito normalmente 200, altas 201.

## 13. Catálogo de mensajes `ERROR.*` y `SUCCESS.*`

Literales únicos de `src`; algunos pertenecen a features no montadas/incompletas.

### Errores

- **ADMIN / CLIENT / usuario:** `ERROR.ADMIN.USER_UUID_NOT_FOUND`, `ERROR.CLIENT.BOTH_PASSWORDS_REQUIRED`, `ERROR.CLIENT.INVALID_CURRENT_PASSWORD`, `ERROR.CLIENT.INVALID_JSON_FORMAT`, `ERROR.CLIENT.INVALID_UPDATE_DATA`, `ERROR.CLIENT.PROFILE_NOT_FOUND`, `ERROR.CLIENT.UPDATE_FAILED_OR_NOT_FOUND`, `ERROR.CLIENT.USER_NOT_FOUND`, `ERROR.CLIENT.USER_UUID_NOT_FOUND`, `ERROR.CREATE_ADMIN.INVALID_DATA`, `ERROR.CREATE_CLIENT.INVALID_DATA`, `ERROR.CREATE_USER.EMAIL_ALREADY_EXISTS`.
- **AUTH / ORIGIN / sesión:** `ERROR.AUTH.INVALID_CREDENTIALS`, `ERROR.AUTH.INVALID_DATA`, `ERROR.AUTH.INVALID_TOKEN`, `ERROR.AUTH.INVALID_TOKEN_FORMAT`, `ERROR.AUTH.MISSING_TOKEN`, `ERROR.AUTH.MISSING_USER`, `ERROR.AUTH.ROLE_NOT_AUTHORIZED`, `ERROR.AUTH.TOKEN_EXPIRED`, `ERROR.ORIGIN.FORBIDDEN`, `ERROR.REFRESH.INVALID_DATA`, `ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN`, `ERROR.REFRESH.USER_NOT_FOUND`. La falta de `JWT_SECRET` es un error de configuración al iniciar, no un error de petición.
- **Barbería / empleado / servicio / suscripción / galería:** `ERROR.BARBERSHOP.ALREADY_JOINED`, `ERROR.BARBERSHOP.CLOSED_DAY`, `ERROR.BARBERSHOP.INVALID_ID`, `ERROR.BARBERSHOP.INVALID_CREATE_DATA`, `ERROR.BARBERSHOP.INVALID_UPDATE_DATA`, `ERROR.BARBERSHOP.INVALID_IMAGE`, `ERROR.BARBERSHOP.INVALID_SCHEDULE`, `ERROR.BARBERSHOP.NOT_ACTIVE`, `ERROR.BARBERSHOP.NOT_FOUND`, `ERROR.BARBERSHOP_GALLERY.ASSET_CLEANUP_FAILED`, `ERROR.BARBERSHOP_GALLERY.FILE_REQUIRED`, `ERROR.BARBERSHOP_GALLERY.INVALID_CAPTION`, `ERROR.BARBERSHOP_GALLERY.INVALID_ID`, `ERROR.BARBERSHOP_GALLERY.MEDIA_TYPE_MISMATCH`, `ERROR.BARBERSHOP_GALLERY.NOT_FOUND`, `ERROR.BARBERSHOP_GALLERY.SAVE_FAILED`, `ERROR.BARBERSHOP_GALLERY.UPLOAD_FAILED`, `ERROR.BARBERSHOP_PROFILE.INVALID_DATA`, `ERROR.EMPLOYEE.ALREADY_LINKED`, `ERROR.EMPLOYEE.INVALID_ID`, `ERROR.EMPLOYEE.INVALID_QUERY`, `ERROR.EMPLOYEE.NOT_FOUND`, `ERROR.EMPLOYEE.NOT_FOUND_OR_INACTIVE`, `ERROR.EMPLOYEE.PENDING_RESERVATIONS`, `ERROR.EMPLOYEE.SERVICE_NOT_AVAILABLE`, `ERROR.EMPLOYEE_AGENDA.INVALID_DATA`, `ERROR.JOIN_BARBERSHOP.INVALID_DATA`, `ERROR.SERVICE.HAS_RESERVATIONS`, `ERROR.SERVICE.INVALID_DURATION`, `ERROR.SERVICE.INVALID_ID`, `ERROR.SERVICE.INVALID_QUERY`, `ERROR.SERVICE.INVALID_UPDATE_DATA`, `ERROR.SERVICE.NOT_FOUND`, `ERROR.SERVICES.INVALID_FOR_BARBERSHOP`, `ERROR.SUBSCRIPTION.FEATURE_NOT_INCLUDED`, `ERROR.SUBSCRIPTION.INVALID_DATE`, `ERROR.SUBSCRIPTION.INVALID_REQUESTED_COUNT`, `ERROR.SUBSCRIPTION.INVALID_SCOPE`, `ERROR.SUBSCRIPTION.LIMIT_REACHED`, `ERROR.SUBSCRIPTION.NOT_ACTIVE`, `ERROR.SUBSCRIPTION.PAID_PLAN_REQUIRED`, `ERROR.SUBSCRIPTION.VIDEO_METADATA_REQUIRED`, `ERROR.SUBSCRIPTION.VIDEO_DURATION_LIMIT_EXCEEDED`, `ERROR.SYNC_SERVICES.INVALID_DATA`.
- **DB / HTTP / archivos:** `ERROR.DATABASE.CONNECTION_LOST`, `ERROR.DATABASE.DUPLICATE_ENTRY`, `ERROR.DATABASE.VALIDATION_FAILED`, `ERROR.INTERNAL_SERVER`, `ERROR.MULTER.FILE_TOO_LARGE`, `ERROR.MULTER.INVALID_FILE`, `ERROR.MULTER.INVALID_FILE_CONTENT`, `ERROR.MULTER.INVALID_FILE_TYPE`, `ERROR.REQUEST.INVALID`.
- **Push token:** `ERROR.PUSH_TOKEN.INVALID_DATA`.
- **Reservas:** `ERROR.RESERVATION.BEFORE_OPENING`, `ERROR.RESERVATION.CANCELLATION_TIME_EXPIRED`, `ERROR.RESERVATION.INVALID_DATA`, `ERROR.RESERVATION.INVALID_DATE`, `ERROR.RESERVATION.INVALID_ID`, `ERROR.RESERVATION.INVALID_PAST_DATE`, `ERROR.RESERVATION.INVALID_SLOT_INTERVAL`, `ERROR.RESERVATION.NO_DATA_PROVIDED`, `ERROR.RESERVATION.NOT_FOUND_OR_NOT_PENDING`, `ERROR.RESERVATION.NOT_FOUND_OR_UNAUTHORIZED`, `ERROR.RESERVATION.NOT_MODIFIABLE`, `ERROR.RESERVATION.OUT_OF_SCHEDULE_LIMITS`, `ERROR.RESERVATION.TIME_SLOT_OVERLAP`, `ERROR.RESERVATIONS.INVALID_QUERY_PARAMS`.

### Éxitos

`SUCCESS.ADMIN.CREATED`, `SUCCESS.BARBERSHOP.DETAIL_RECOVERED`, `SUCCESS.BARBERSHOP.JOINED`, `SUCCESS.BARBERSHOP.PRIVATE_CODE_RECOVERED`, `SUCCESS.BARBERSHOP.PRIVATE_CODE_ROTATED`, `SUCCESS.BARBERSHOP.SCHEDULE_RECOVERED`, `SUCCESS.BARBERSHOP.SCHEDULE_SAVED`, `SUCCESS.BARBERSHOPS.PROFILE_RECOVERED`, `SUCCESS.BARBERSHOPS.RECOVERED`, `SUCCESS.BARBERSHOP_GALLERY.MEDIA_DELETED`, `SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPDATED`, `SUCCESS.BARBERSHOP_GALLERY.MEDIA_UPLOADED`, `SUCCESS.CLIENT.CREATED`, `SUCCESS.CLIENT.PROFILE_RECOVERED`, `SUCCESS.CLIENT.PROFILE_UPDATED`, `SUCCESS.EMPLOYEE.STATUS_RETRIEVED`, `SUCCESS.EMPLOYEES.RECOVERED`, `SUCCESS.EMPLOYEE_AGENDA.FETCHED`, `SUCCESS.EMPLOYEE_SERVICES.SYNCED`, `SUCCESS.LOGIN.AUTHENTICATED`, `SUCCESS.RESERVATION.CANCELLED`, `SUCCESS.RESERVATION.CREATED`, `SUCCESS.RESERVATION.UPDATED`, `SUCCESS.RESERVATIONS.RECOVERED`, `SUCCESS.SERVICES.ACTIVATED`, `SUCCESS.SERVICES.DEACTIVATED`, `SUCCESS.SERVICES.RECOVERED`, `SUCCESS.SERVICES.UPDATED`, `SUCCESS.SUBSCRIPTION.HISTORY_RECOVERED`, `SUCCESS.SUBSCRIPTION.PLANS_RECOVERED`, `SUCCESS.SUBSCRIPTION.RECOVERED`, `SUCCESS.SESSION.REFRESHED`, `SUCCESS.SESSION.REVOKED`, `SUCCESS.TOKEN.REGISTERED`.

## 14. Inconsistencias y límites visibles en el código

Hallazgos comparando archivos; no afirman condiciones de producción no comprobadas.

1. **Push token:** validator declara `pushTokenData.push_token`/`device_type`, controller consume `token`/`deviceType`, DTO también usa camelCase. Además el shape interno se pasa como objeto plano a `z.object`, no como `z.object({...})` anidado.
2. **Alias agenda:** `get_employee_schedule.model.ts` incluye reserva con alias `client` y `service`; asociaciones usan `Client` y `ServiceDetails`.
3. **Planes y activación:** los planes viven en `sub_tiers`; `active_subscriptions` tiene una fila por BusinessAdmin y la comparten todas sus barberías. Inicial/Prueba (tier 0, gratis; 1 barbería/admin, 2 fotos, 0 videos, 2 empleados, 3 servicios), Plata (tier 1, $34.900 COP/mes; 2, 5 fotos, 1 video de 15 s, 5 empleados, 10 servicios), Oro (tier 2, $69.900 COP/mes; 3, 9 fotos, 1 video de 30 s, 10 empleados, 15 servicios) y Platino (tier 3, $129.900 COP/mes; 5, 15 fotos, 3 videos de 90 s, 15 empleados, 30 servicios, portada estática/video de hasta 15 s). Ningún plan habilita portada GIF. Cada nuevo BusinessAdmin recibe suscripción tier 0 activa. El perfil y la reserva pública requieren barbería activa y plan pago vigente. Al vencer un periodo pago, se conserva la información y se vuelve al tier 0; la activación de barberías sigue fuera del alcance y corresponde a superadmin.
4. **Alta empleado:** crea User con rol Employee y tokens, no fila Employee; el link a barbería ocurre después.
5. **Nomenclatura de alta empleado:** wrapper `create_client_data`, éxito `SUCCESS.CLIENT.CREATED`, error `ERROR.CREATE_CLIENT.INVALID_DATA`.
6. **Clasificación de archivo inválido:** el upload general de Multer reporta filtro inválido como `MulterError` genérico; la carga de galería distingue extensión/MIME, contenido no admitido y límite de tamaño (HTTP 413).
7. **Alias `@/` de TypeScript:** usado por validator de admin; tsconfig define paths, pero los scripts no ejecutan `tsconfig-paths/register` ni `tsc-alias`. El código fuente no demuestra resolución/rewrite en build/start.
8. **Orden de entorno Cloudinary:** `cloudinary.config()` corre al importar Multer; `app.ts` ejecuta `dotenv.config()` dentro de la función. La configuración de Cloudinary puede evaluarse antes de esa llamada según el orden de imports. `db-config.ts` también carga dotenv al importar.
9. **Puerto:** `index.ts` siempre pasa `Number(PORT)`; ausente se vuelve NaN en vez del default 3000 declarado por app.
10. **Cron arranca independientemente:** `app()` devuelve Promise que `index.ts` no espera; timeout inicia cron aunque conexión/listen siga pendiente.
11. **Ventana cron:** log habla de pendientes “hoy”, búsqueda cubre 600 días previos; cron no fija timezone explícita.
12. **PATCH perfil no parcial:** validator exige name/lastName/phone/email aunque método sea PATCH.
13. **Servicio de barbería:** service list ahora devuelve lista vacía correctamente si no hay perfil; la consulta aplica además el estado activo para ocultar bajas lógicas.
14. **Sync sin transacción:** borra relaciones employee-service y después bulk-inserta, sin transacción compartida.
15. **Vinculación por código:** el vínculo y la rotación del código usan una transacción; la barbería se bloquea y se compara el código vigente para rechazar códigos ya rotados.
16. **Avatar PATCH:** upload ocurre antes de validator; validator de update responde directamente en error sin limpiar `req.file`. La limpieza está en service cuando éste se ejecuta y falla.
17. **Constraint de slots:** altas y reprogramaciones bloquean la fila Employee y validan antes de escribir. `db/init.sql` define `uq_employee_slot` para empleado, instante y slot de inicio; la BD de desarrollo también lo confirmó mediante `SHOW INDEX FROM reservations`. La prueba de intervalos parciales verifica además el solapamiento que ese índice por sí solo no puede impedir.
18. **Rutas y mensajes heterogéneos:** `getBarbershopProfile` es POST; varios mensajes de employee reutilizan etiquetas `RESERVATIONS` o `CLIENT`. El bloque comentado `API_ROUTES` en router no es contrato actual y contiene coma faltante visible.
19. **Health check:** `GET /` devuelve headers completos de la petición en `result.Headers`, sin auth/origen.
20. **Estados/tablas:** se declara modelo Status pero no hay seed/catálogo visible aquí que documente etiquetas; las reglas de negocio usan IDs numéricos.

## 15. Comandos de uso

Desde `C:\Users\USUARIO\Desktop\Proyecto-Agora\backend`:

```powershell
npm install
npm run dev
npm run build
npm start
```

`npm ci` está disponible para instalación desde `package-lock.json`. Desarrollo ejecuta `src/index.ts`; build compila con `tsc` a `dist`; `npm start` requiere el build previo y entorno configurado.

`backend-doctor.bat` ejecuta pruebas integradas contra la base definida por `DB_HOST`/`DB_NAME`, incluyendo listado/detalle de barberías propias, nómina, servicios activos/inactivos y edición protegida por reservas históricas, lectura de plan/historial, reservas de negocio y cancelación BusinessAdmin, además de edición de caption, reemplazo y eliminación de medios, edición de barbería, vínculos de empleados, horario, elegibilidad de reservas y 20 intentos concurrentes para el mismo slot. En la ejecución normal también sube imágenes de perfil/portada y medios de galería a Cloudinary: verifica las carpetas con ID y slug de barbería, descarga los medios de prueba para comparar los bytes servidos con el archivo original y requiere reducción de tamaño para la foto y el video. El doctor crea JPEGs de prueba y usa el WebM sintético incluido `backend-doctor-test-video.webm`, copiando los archivos temporalmente antes de la carga. Al finalizar borra las copias temporales, filas de prueba y assets remotos con el `resource_type` correcto (`image` o `video`); el fixture del repositorio se conserva. La suite puede ejecutarse sin operaciones Cloudinary en modo automático:

```powershell
$env:BARBERSYNC_DOCTOR_MODE = "automatic"
$env:BARBERSYNC_DOCTOR_NO_PAUSE = "1"
$env:BARBERSYNC_DOCTOR_SKIP_CLOUDINARY = "1"
.\backend-doctor.bat
```

El doctor muestra `DB_HOST` y `DB_NAME` al iniciar y limpia los datos asociados a sus cuentas de prueba; ejecútalo solo contra una base de desarrollo. Si una limpieza remota falla, el doctor informa el error y termina con estado fallido en vez de considerar la ejecución exitosa.

El esquema de referencia para el entorno de desarrollo está en `db/init.sql`, incluyendo el estado activo de servicios y el vencimiento e historial de suscripciones. No se mantiene una migración incremental independiente para este entorno.

Variables requeridas por referencias de código: `PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `JWT_SECRET`, `CLOUD_NAME`, `API_KEY`, `API_SECRET`. No se incluyen valores ni credenciales.

