# FarmaGest - Sistema Web de Gestión para Farmacia

React (frontend) + NestJS (backend) + PostgreSQL. Carpetas: `frontend/`, `backend/`, `backend/k8s/`, `docker-compose.yml`. Guías para exponer: `GUIA_EXPOSICION.md` (guion general) y `GUIA_CODIGO.md` (punto por punto con fragmentos reales).

## Ejecutar el sistema completo (modo desarrollo)
Se necesitan **dos terminales**: una para el backend y otra para el frontend.

### 1) Backend
```bash
cd backend
cp .env.example .env        # editar DB_USER / DB_PASSWORD con los de su PostgreSQL
npm install
npm run start:dev           # http://localhost:3000   -   Swagger: http://localhost:3000/api/docs
```
Antes, cree la base vacía en PostgreSQL: `CREATE DATABASE farmagest;` (desde pgAdmin o con `psql -U postgres`).
Las tablas se crean solas (`DB_SYNC=true`) y, si la base está vacía, se cargan usuarios y datos de ejemplo:

| Usuario | Rol | Contraseña |
|---|---|---|
| dueno@farmacia.bo | Dueño | Farmacia#2026 |
| regente@farmacia.bo | Regente | Farmacia#2026 |
| farma@farmacia.bo | Farmacéutico | Farmacia#2026 |

### 2) Frontend
```bash
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:3000
npm install
npm run dev                 # http://localhost:5173
```
Ingrese con alguno de los usuarios de la tabla de arriba y complete el widget **Cloudflare Turnstile** (si no hay claves configuradas, el login funciona en modo desarrollo). Desde la pantalla de login también puede crear una cuenta (rol Farmacéutico) y recuperar su contraseña con un código de 6 dígitos.

## Con Docker (punto 18)
```bash
docker compose up --build
```
## Con Kubernetes (punto 19) - ejemplo con minikube
```bash
minikube start
eval $(minikube docker-env)                 # construir la imagen dentro de minikube
docker build -t farmagest-backend:1.0 ./backend
kubectl apply -f backend/k8s/
kubectl -n farmagest get pods               # esperar a que estén Running
minikube service backend -n farmagest --url # URL de la API
```

## Rúbrica
| # | Requisito | Dónde está |
|---|---|---|
| 1 | Objetivo | Sistema de gestión de farmacia (este README) |
| 2 | Menú | Frontend `App.jsx` (el menú cambia según el rol) |
| 3 | CRUD con eliminación lógica | `common/crud.service.ts` (campo `activo`) en productos, categorías, clientes, proveedores, usuarios |
| 4-5 | React y NestJS | `frontend/`, `backend/` |
| 6 | Validaciones | DTO con `class-validator` en cada módulo + `ValidationPipe` global (`main.ts`) |
| 7 | Reporte PDF | `reportes/` (ventas, inventario, por vencer, bajo stock) |
| 8 | Gráfico estadístico | `estadisticas/` (ventas por día, más vendidos) |
| 9 | Contraseña débil/intermedio/fuerte, encriptada | `auth/password.ts` + bcrypt en `auth.service.ts` |
| 10 | Login, permisos y CAPTCHA (Cloudflare Turnstile) | `auth/`, `common/auth.guard.ts`, `auth/captcha.service.ts (Cloudflare Turnstile)` |
| 11 | 3 intentos y bloqueo temporal | `auth.service.ts` (`BLOQUEO_MINUTOS`, por defecto 5) |
| 12 | Olvidó su contraseña | Código de 6 dígitos por correo real (Brevo API) + verificación: `POST /auth/olvide-password`, `/auth/verificar-codigo`, `/auth/restablecer-password` |
| 13 | Log de acceso | `log-acceso/` (usuario, IP, evento, navegador, fecha) |
| 14 | Móvil | Frontend responsivo |
| 15 | Swagger | `/api/docs` |
| 16-17 | GitHub, Telegram y sitio gratuito | Los hace usted: subir el repositorio, desplegar y enviar ambos enlaces |
| 18-19 | Docker y Kubernetes | `docker-compose.yml`, `backend/Dockerfile`, `k8s/` |
| 20 | Agente inteligente (opcional) | Incluido: `backend/src/agente/` (consulta con Claude sobre el inventario; si no hay API key responde con reglas). `POST /agente/consultar` |

## Notas
- Recuperación de contraseña (punto 12): se envía un **código de 6 dígitos por correo real** con la API HTTP de Brevo (`backend/src/mail/mail.service.ts`), igual al flujo del repo de referencia (código + verificación + restablecer). Configure `BREVO_API_KEY`, `BREVO_FROM_EMAIL` y `BREVO_FROM_NAME` en el `.env`. Si no están, el código se muestra en la consola del backend (modo desarrollo) para no bloquear las pruebas. El código se guarda hasheado con bcrypt y vence en 10 minutos.
- En producción: `DB_SYNC=false`, un `JWT_SECRET` largo y aleatorio, y cambiar las contraseñas de ejemplo.
- El frontend ya está conectado al backend (`frontend/src/api.js` y `store.jsx`). La dirección de la API se configura con `VITE_API_URL`.
- Al publicar: en el backend poner la URL del frontend en `FRONTEND_URL` (CORS) y en el frontend poner la URL del backend en `VITE_API_URL`.
- Catálogo público (extra): `GET /ventas/catalogo` y `POST /ventas/reservar` (acepta `items[]` del carrito, máx. 10 por producto, expira en 2 h, no descuenta stock hasta entregar). El carrito y el diseño de tienda están en `frontend/src/Portal.jsx` y `pages/Catalogo.jsx`.
