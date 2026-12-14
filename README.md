# FarmaGest – Sistema Web de Gestión para Farmacia

React (frontend) + NestJS (backend) + MariaDB. Carpetas: `frontend/`, `backend/`, `k8s/`, `docker-compose.yml`.

## Ejecutar el backend (modo desarrollo)
```bash
cd backend
cp .env.example .env        # editar DB_USER / DB_PASSWORD con los de su MariaDB/XAMPP
npm install
npm run start:dev           # http://localhost:3000   ·   Swagger: http://localhost:3000/api/docs
```
Antes, cree la base vacía: `CREATE DATABASE farmagest CHARACTER SET utf8mb4;`
Las tablas se crean solas (`DB_SYNC=true`) y, si la base está vacía, se cargan usuarios y datos de ejemplo:

| Usuario | Rol | Contraseña |
|---|---|---|
| dueno@farmacia.bo | Dueño | Farmacia#2026 |
| regente@farmacia.bo | Regente | Farmacia#2026 |
| farma@farmacia.bo | Farmacéutico | Farmacia#2026 |

## Con Docker (punto 18)
```bash
docker compose up --build
```
## Con Kubernetes (punto 19) – ejemplo con minikube
```bash
minikube start
eval $(minikube docker-env)                 # construir la imagen dentro de minikube
docker build -t farmagest-backend:1.0 ./backend
kubectl apply -f k8s/
kubectl -n farmagest get pods               # esperar a que estén Running
minikube service backend -n farmagest --url # URL de la API
```

## Rúbrica
| # | Requisito | Dónde está |
|---|---|---|
| 1 | Objetivo | Sistema de gestión de farmacia (este README) |
| 2 | Menú | Frontend `App.jsx` (según rol) |
| 3 | CRUD con eliminación lógica | `common/crud.service.ts` (campo `activo`) en productos, categorías, clientes, proveedores, usuarios |
| 4–5 | React y NestJS | `frontend/`, `backend/` |
| 6 | Validaciones | DTO con `class-validator` en cada módulo + `ValidationPipe` global (`main.ts`) |
| 7 | Reporte PDF | `reportes/` (ventas, inventario, por vencer, bajo stock) |
| 8 | Gráfico estadístico | `estadisticas/` (ventas por día, más vendidos) |
| 9 | Contraseña débil/intermedio/fuerte, encriptada | `auth/password.ts` + bcrypt en `auth.service.ts` |
| 10 | Login, permisos y CAPTCHA | `auth/`, `common/auth.guard.ts`, `auth/captcha.service.ts` |
| 11 | 3 intentos y bloqueo temporal | `auth.service.ts` (`BLOQUEO_MINUTOS`, por defecto 5) |
| 12 | Olvidó su contraseña | `POST /auth/olvide-password` y `/auth/restablecer-password` (enlace de un solo uso, 30 min) |
| 13 | Log de acceso | `log-acceso/` (usuario, IP, evento, navegador, fecha) |
| 14 | Móvil | Frontend responsivo |
| 15 | Swagger | `/api/docs` |
| 16–17 | GitHub, Telegram y sitio gratuito | Los hace usted: subir el repositorio, desplegar y enviar ambos enlaces |
| 18–19 | Docker y Kubernetes | `docker-compose.yml`, `backend/Dockerfile`, `k8s/` |
| 20 | Agente inteligente | `agente/` (`POST /agente/consultar`; con `ANTHROPIC_API_KEY` usa Claude) |

## Notas
- El envío de correo de recuperación está simulado: el enlace sale en la consola del backend. Para producción se conecta un SMTP (Nodemailer).
- En producción: `DB_SYNC=false`, un `JWT_SECRET` largo y aleatorio, y cambiar las contraseñas de ejemplo.
- El frontend aún usa datos de ejemplo internos; falta conectarlo a esta API.
