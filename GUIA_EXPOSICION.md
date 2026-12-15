# Guía de exposición — FarmaGest (20 puntos)

> Cheat sheet para exponer en ~10 minutos. Está basada **en el código real** de este repositorio.

---

## 0. Guion sugerido (8–10 min)

1. **0:00 – 0:45 · Qué es.** “Sistema web de gestión para una farmacia: controla productos, lotes con vencimiento, ventas, reservas del público, alertas, usuarios y reportes. Frontend React, backend NestJS y PostgreSQL.”
2. **0:45 – 1:45 · Arquitectura.** Muestra `frontend/src/` y `backend/src/`. Explica que el frontend **nunca habla directo con la BD**: todo pasa por `api.js` → controladores Nest → servicios → TypeORM → Postgres.
3. **1:45 – 3:30 · Backend.** `app.module.ts` (módulos, BD, JWT, guard global), `main.ts` (ValidationPipe, CORS, Swagger), un CRUD (`productos`) y la eliminación lógica.
4. **3:30 – 5:00 · Seguridad.** Login con Turnstile, bcrypt, JWT, roles, 3 intentos + bloqueo, recuperación por correo, log de acceso.
5. **5:00 – 6:30 · Funcionalidad extra.** Gráficos, PDF, inventario FEFO, catálogo público + carrito de reservas (2 h, no descuenta stock hasta entregar).
6. **6:30 – 8:00 · Frontend.** `main.jsx` → `App.jsx` → `store.jsx` → páginas. Menú por rol, diseño responsive, Portal público con carrito.
7. **8:00 – 9:30 · Deploy.** Docker, Kubernetes y sitios gratuitos (lo que configuró el estudiante). Menciona `/api/health` y `/api/docs`.
8. **9:30 – 10:00 · Cierre.** “Todo lo que ve el cliente está validado otra vez en el servidor; el precio lo fija el backend, nunca el navegador.”

---

## 1. Mapa rápido del código

### Backend (`backend/src/`)

| Archivo / carpeta | Para qué sirve |
|---|---|
| `main.ts` | Bootstrap: CORS, `ValidationPipe` global, Swagger en `/api/docs`, puerto. |
| `app.module.ts` | Config, TypeORM + Postgres, JWT global, **AuthGuard global**, lista de módulos y seed. |
| `app.controller.ts` | `GET /api/health` (y `/health`, `/healt`) para uptime de Render/K8s. |
| `common/auth.guard.ts` | Guard global: `@Publico()` deja pasar; si no, exige JWT; si hay `@Roles()`, valida rol. |
| `common/roles.ts` | Decoradores `@Publico()` y `@Roles('Dueño','Regente')`. |
| `common/crud.service.ts` | CRUD base y **eliminación lógica** (`activo = false`). |
| `common/pdf.ts` | Helper con `pdfkit` que arma la respuesta PDF. |
| `common/utilidades.ts` | Fechas, decimales, y `datosCliente(req)` → IP + navegador. |
| `auth/` | Login, registro, fortaleza, recuperación, JWT, CAPTCHA, intentos/bloqueo. |
| `auth/password.ts` | Reglas de contraseña débil / intermedio / fuerte. |
| `auth/captcha.service.ts` | Cloudflare Turnstile `siteverify` con fallback en desarrollo. |
| `mail/mail.service.ts` | Envío real del código por **Brevo API HTTP** (fallback en consola). |
| `usuarios/` | Usuarios, cambio de rol, alta/baja lógica y reinicio de bloqueo. |
| `categorias/ productos/` | Catálogo maestro con CRUD + baja/activación lógica. |
| `inventario/` | Lotes, movimientos, stock vigente, alertas y descuento **FEFO**. |
| `clientes/ proveedores/` | Personas con CRUD y baja lógica. |
| `ventas/` | Ventas, reservas internas y reservas públicas con carrito. |
| `estadisticas/` | Datos agregados para el dashboard. |
| `reportes/` | 4 endpoints que generan PDF. |
| `log-acceso/` | Registro de ingreso, salida y fallos. |
| `agente/` | Asistente opcional (Claude + fallback por reglas) sobre el inventario. |
| `seed.service.ts` | Datos de ejemplo y usuarios con contraseña hasheada. |

### Frontend (`frontend/src/`)

| Archivo | Para qué sirve |
|---|---|
| `main.jsx` | `BrowserRouter` + `StoreProvider` + `App` + CSS global. |
| `api.js` | Cliente HTTP único: token Bearer, errores, descarga y `blobUrl` para PDF. |
| `store.jsx` | Contexto global: usuario, datos, cargas, toasts y `entrar()/logout()`. |
| `App.jsx` | Menú lateral filtrado por rol + rutas (`Routes`). Si no hay usuario, muestra `Portal`. |
| `Portal.jsx` | Tienda pública: header con login y carrito, hero, catálogo, pasos, footer. |
| `pages/Catalogo.jsx` | Catálogo + filtros + tarjetas + carrito lateral + reserva. |
| `pages/Login.jsx` | Login / registro / olvidé / restablecer con Turnstile y medidor. |
| `pages/Dashboard.jsx` | KPIs y dos gráficos con Recharts. |
| `pages/Productos.jsx`, `Inventario.jsx`, `Alertas.jsx`, `Ventas.jsx`, `Personas.jsx`, `Usuarios.jsx`, `LogAcceso.jsx` | Pantallas CRUD/operativas. |
| `pages/Reportes.jsx` | Previsualización y descarga de PDFs. |
| `styles.css` | Diseño global, variables de color y media queries. |

---

## 2. Flujo de una petición (memorizar)

```
Usuario (React)
  → api.js  (agrega Authorization: Bearer <JWT>)
  → Controlador Nest (@Body DTO / @Param ParseIntPipe)
  → ValidationPipe (class-validator: whitelist + forbidNonWhitelisted)
  → AuthGuard (token + rol) salvo @Publico()
  → Servicio (reglas de negocio: stock, precios, FEFO, bcrypt…)
  → TypeORM Repository → PostgreSQL
  → JSON de vuelta → store.jsx recarga los datos → pantalla se actualiza
```

**Frase clave:** “El navegador solo envía intenciones; el servidor decide precios, permisos y stock.”

---

## 3. Los 20 puntos de la rúbrica

| # | Requisito | Dónde está | Qué decir / qué mostrar |
|---|---|---|---|
| 1 | **Objetivo** | `README.md`, `app.module.ts` | Sistema de gestión de farmacia: inventario por lotes, ventas/reservas, alertas, usuarios y reportes. |
| 2 | **Menú** | `frontend/src/App.jsx` (`RUTAS`, `permitidas`) | El menú se construye filtrando rutas por `user.rol`. Muestra el `pill` con cantidad de alertas. |
| 3 | **CRUD + eliminación lógica** | `common/crud.service.ts`, entidades con `activo` | `DELETE` no borra: llama `cambiarEstado(id, false)`. `PATCH /:id/activar` revierte. Así se conserva el historial de ventas/lotes. |
| 4 | **React** | `frontend/` | SPA con Vite, componentes por página, `react-router-dom`, contexto (`store.jsx`) y Recharts. |
| 5 | **NestJS** | `backend/` | Arquitectura modular: controller → service → entity/DTO, TypeORM con PostgreSQL. Módulos: auth, productos, inventario, ventas, etc. |
| 6 | **Validaciones** | DTOs + `main.ts` | `class-validator` en cada DTO y `ValidationPipe({whitelist:true, forbidNonWhitelisted:true, transform:true})`. `ParseIntPipe` en ids. Ej: `ReservaPublicaDto` limita 1–10 unidades. |
| 7 | **Reporte PDF** | `reportes/`, `common/pdf.ts`, `Reportes.jsx` | 4 PDFs: ventas, inventario, por vencer, bajo stock. El frontend usa `blobUrl()` para previsualizar en `iframe` y `descargar()` para guardar. |
| 8 | **Gráfico estadístico** | `estadisticas/`, `Dashboard.jsx` | `ventasPorDia()` (7 días con QueryBuilder) y `masVendidos()` (top 5). Se pintan con dos `BarChart` de Recharts. |
| 9 | **Contraseña fuerte + bcrypt** | `auth/password.ts`, `auth.service.ts` | 5 reglas (8 chars, minúscula, mayúscula, número, símbolo). `POST /auth/fortaleza` para el medidor; registro rechaza “débil”. Guardo `bcrypt.hash(p, 10)`; columna `select:false`; login usa `bcrypt.compare`. |
| 10 | **Login, roles y CAPTCHA** | `auth/`, `common/auth.guard.ts`, `captcha.service.ts` | JWT de 8 h. Guard global + `@Publico()` + `@Roles()`. Turnstile: el front renderiza el widget y el backend valida el token contra Cloudflare; sin `TURNSTILE_SECRET_KEY` entra en modo desarrollo. Roles: Dueño, Regente, Farmacéutico. |
| 11 | **3 intentos + bloqueo temporal** | `auth.service.ts` (`MAX_INTENTOS`, `registrarFallo`) | `intentosFallidos` en el usuario; al 3.º se guarda `bloqueadoHasta` (5 min por defecto) y responde **HTTP 423**. Login correcto reinicia contador y bloqueo. |
| 12 | **Olvidó su contraseña** | `auth.service.ts`, `mail.service.ts`, `Login.jsx` | Código aleatorio de 6 dígitos, guardado **hasheado**, expira en 10 min, enviado por **Brevo**. Endpoints: `olvide-password`, `verificar-codigo`, `restablecer-password`. Respuesta igual exista o no el correo (anti-enumeración). |
| 13 | **Log de acceso** | `log-acceso/` | Entidad con `usuario, evento, ip, navegador, fecha`. Eventos: `ingreso`, `salida`, `fallido`. `datosCliente(req)` lee headers con `trust proxy`. Visible solo para Dueño/Regente. |
| 14 | **Mobile** | `styles.css` | Media queries en 980 / 860 / 520 px: el sidebar se vuelve horizontal, tablas con scroll, y el carrito pasa a ser un drawer lateral con backdrop. |
| 15 | **Swagger** | `main.ts` | `SwaggerModule.setup('api/docs', ...)` con `addBearerAuth()`. Cada módulo tiene `@ApiTags`; botón “Authorize” para pegar el JWT. |
| 16–17 | **GitHub, Telegram y sitio gratuito** | Lo hace el estudiante | Repositorio subido, backend en Render, frontend en Vercel, y enviar ambos enlaces por Telegram. `VITE_API_URL` y `FRONTEND_URL` deben apuntarse el uno al otro. |
| 18 | **Docker** | `backend/Dockerfile`, `docker-compose.yml` | Dockerfile multi-stage (compila TS y copia solo `dist` + prod deps). Compose levanta Postgres 16 + backend, con `healthcheck` y volumen persistente. `docker compose up --build`. |
| 19 | **Kubernetes** | `backend/k8s/deployement.yaml` (nombre con typo), `service.yaml` | Deployment con `envFrom: secretRef: backend-env`, `readinessProbe` en `/api/health`, Service `LoadBalancer`. En minikube: construir `proy-backend:v1` dentro del clúster y `kubectl apply -f backend/k8s/`. |
| 20 | **Agente inteligente (opcional)** | `backend/src/agente/`, registrado en `app.module.ts` | `POST /agente/consultar` (Dueño/Regente) toma `inventario.alertas()`, usa Claude si hay `ANTHROPIC_API_KEY`; si no, responde con una regla simple. Siempre hay demo. |

**Extra que también puedes mencionar:** catálogo público (`GET /ventas/catalogo`) y reservas con carrito (`POST /ventas/reservar` con `items[]`), máx. 10 por producto, vigencia 2 h, y el stock **no se descuenta hasta que el personal entrega** la reserva.

---

## 4. Endpoints que conviene saber nombrar

| Grupo | Endpoints |
|---|---|
| Públicos | `GET /auth/captcha`, `POST /auth/fortaleza`, `POST /auth/registro`, `POST /auth/login`, `POST /auth/olvide-password`, `POST /auth/verificar-codigo`, `POST /auth/restablecer-password`, `GET /ventas/catalogo`, `POST /ventas/reservar`, `GET /api/health` |
| Sesión | `POST /auth/logout`, `GET /auth/perfil` |
| CRUD | `/categorias`, `/productos`, `/clientes`, `/proveedores`, `/usuarios` (GET/POST/PATCH, DELETE lógico, `PATCH /:id/activar`) |
| Inventario | `GET/POST /inventario/lotes`, `GET /inventario/movimientos`, `GET /inventario/alertas` |
| Ventas | `GET/POST /ventas`, `PATCH /ventas/:id/entregar`, `PATCH /ventas/:id/anular` |
| Stats / PDF | `/estadisticas/resumen`, `/estadisticas/ventas-por-dia`, `/estadisticas/mas-vendidos`, `/reportes/ventas`, `/reportes/inventario`, `/reportes/por-vencer`, `/reportes/bajo-stock` |
| Otros | `GET /log-acceso`, `POST /agente/consultar` |

---

## 5. Preguntas probables y respuesta corta

- **¿Por qué JWT?** Es stateless, escalable y expira en 8 h. El guard verifica la firma en cada petición; no dependo de sesiones en memoria.
- **¿El cliente puede cambiar el precio?** No. El carrito envía solo `productoId` y `cantidad`; `ventas.service.ts` toma `producto.precio` desde la BD y calcula el total.
- **¿Qué pasa con una reserva vencida?** `expirarReservas()` la marca `Anulada` al listar o entregar. Nunca descontó stock, así que no hay que devolverlo.
- **¿Qué es FEFO?** *First Expired, First Out*: al vender, se descuenta primero el lote que vence antes. Va dentro de una transacción para no dejar lotes a medias.
- **¿Por qué no borrar registros?** Por integridad: ventas, lotes y movimientos apuntan a productos/clientes. Borrar físicamente rompería el historial y las llaves foráneas.
- **¿El CAPTCHA bloquea las pruebas locales?** No. Sin `TURNSTILE_SECRET_KEY` el servicio devuelve `true` en modo desarrollo; con clave, llama a `siteverify` de Cloudflare.
- **¿El correo es simulado?** Es real con Brevo si están `BREVO_API_KEY` y `BREVO_FROM_EMAIL`. Si faltan, se imprime el código en consola para no trabar la demo. Nunca se revela si el correo existe.
- **¿Cómo sabe el frontend el rol?** Lo guarda en `sessionStorage` al hacer login y filtra el menú; pero **el backend vuelve a validar** el rol con `@Roles()`.
- **¿DB_SYNC en producción?** Debe ser `false` y usar migraciones; en desarrollo está `true` para crear tablas rápido.
- **¿Cómo demuestro el deploy?** `GET /api/health` → `{"status":"ok"}` y Swagger en `/api/docs`. En K8s el readiness probe usa ese mismo endpoint.
- **¿Librerías clave?** `class-validator`, `class-transformer`, `@nestjs/typeorm`, `pg`, `bcryptjs`, `@nestjs/jwt`, `@nestjs/swagger`, `pdfkit`, `recharts`, `react-router-dom`.

---

## 6. Checklist 10 minutos antes de exponer

- [ ] `GET https://farmagestbackend.onrender.com/api/health` responde `status: ok` (si no, Render aún no redeployó).
- [ ] `/api/docs` abre y el botón **Authorize** funciona con un token de prueba.
- [ ] Login con `dueno@farmacia.bo` / `Farmacia#2026` (o `regente@` / `farma@`).
- [ ] Vercel tiene `VITE_API_URL=https://farmagestbackend.onrender.com` y ya fue redeployado.
- [ ] Render tiene `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, `BREVO_API_KEY`, `BREVO_FROM_EMAIL`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`.
- [ ] Hiciste **commit/push** del último cambio (incluye el `AgenteModule` recién registrado).
- [ ] Compilación limpia: `npm run build` en `frontend` y `npx tsc --noEmit` en `backend`.
- [ ] Tenés abiertas 3 pestañas: tienda pública, dashboard y Swagger.

---

## 7. Frases para no trabarte

- “Esto lo valido dos veces: en el DTO con `class-validator` y otra vez en el servicio antes de tocar la base.”
- “La eliminación es lógica para no perder el historial; el registro sigue ahí pero con `activo = false`.”
- “El stock se calcula sumando solo lotes no vencidos, y se descuenta FEFO dentro de una transacción.”
- “El catálogo público no pide login; la reserva expira en 2 horas y se concreta cuando el personal la entrega.”
- “Si falta una clave externa (correo o Turnstile), el sistema entra en modo desarrollo para que la demo no se caiga.”
