# FarmaGest - Sistema Web de Gestión para Farmacia

React (frontend) + NestJS (backend) + PostgreSQL. Carpetas: `frontend/`, `backend/`, `backend/k8s/`, `docker-compose.yml`.

## Ejecutar el sistema completo (modo desarrollo)
Se necesitan **dos terminales**: una para el backend y otra para el frontend.

### 1) Backend
```bash
cd backend
cp .env.example .env        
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



