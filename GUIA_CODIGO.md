# Guía de código — “¿Cómo resolviste este punto?”

> Para cada punto: **archivo → función/símbolo → fragmento real → qué decir señalando la pantalla**.
> Si el profesor dice “muéstramelo en código”, abre el archivo, ve al símbolo y lee en voz alta el fragmento.

---

## 1. Objetivo

**Archivo:** `backend/src/app.module.ts` (array `imports`) y `README.md`.

```ts
AuthModule, UsuariosModule, LogAccesoModule,
CategoriasModule, ProductosModule, InventarioModule, ProveedoresModule, ClientesModule,
VentasModule, EstadisticasModule, ReportesModule, AgenteModule,
```

**Decir:** “Cada dominio de la farmacia es un módulo independiente. Eso es todo el objetivo del sistema dividido en piezas”.

---

## 2. Menú

**Archivo:** `frontend/src/App.jsx` → `RUTAS`, `permitidas`, `<nav>`.

```jsx
const permitidas = RUTAS.filter(r => r[2].includes(user.rol))

{permitidas.map(([to, txt]) => (
  <NavLink key={to} to={to} end>{txt}{to === '/alertas' && nAlertas > 0 && <b className="pill">{nAlertas}</b>}</NavLink>
))}
```

**Decir:** “El menú no está hardcodeado por usuario: filtro el arreglo de rutas según el rol que viene en el JWT guardado en `sessionStorage`. El badge de alertas se calcula con stock bajo y lotes por vencer”.

---

## 3. CRUD con eliminación lógica

**Archivos:** `backend/src/common/crud.service.ts` → `cambiarEstado`; `productos.controller.ts` → `desactivar/activar`; `frontend/src/store.jsx` → `toggleProducto`.

```ts
// crud.service.ts
cambiarEstado(id: number, activo: boolean) {
  return this.actualizar(id, { activo } as unknown as QueryDeepPartialEntity<T>);
}
```

```ts
// productos.controller.ts
@Roles('Dueño', 'Regente') @Delete(':id')
desactivar(@Param('id', ParseIntPipe) id: number) { return this.service.cambiarEstado(id, false); }
@Roles('Dueño', 'Regente') @Patch(':id/activar')
activar(@Param('id', ParseIntPipe) id: number) { return this.service.cambiarEstado(id, true); }
```

```js
// store.jsx
toggleProducto: p => hacer(() => (p.activo ? api.del(`/productos/${p.id}`) : api.patch(`/productos/${p.id}/activar`)), ...)
```

**Decir:** “Nunca hay `DELETE FROM`. El `DELETE` HTTP llama a `cambiarEstado(id,false)` y el registro sigue en la base con `activo=false`; con `PATCH /:id/activar` vuelve. Así no rompo el historial de ventas ni las llaves foráneas”.

---

## 4. React

**Archivos:** `frontend/src/main.jsx`, `store.jsx`, `App.jsx`, `pages/`.

```jsx
createRoot(document.getElementById('root')).render(
  <BrowserRouter><StoreProvider><App /></StoreProvider></BrowserRouter>
)
```

```jsx
const [s, setS] = useState(VACIO)          // datos del backend
const [user, setUser] = useState(...)      // sesión
```

**Decir:** “Es una SPA con Vite. `store.jsx` es el contexto global: carga todos los datos al entrar y cada acción llama a `hacer()` que ejecuta la petición y vuelve a cargar”.

---

## 5. NestJS

**Archivo:** `backend/src/app.module.ts` y cualquier módulo, por ejemplo `productos/`.

```ts
@Module({
  imports: [TypeOrmModule.forFeature([Producto]), InventarioModule],
  controllers: [ProductosController],
  providers: [ProductosService],
})
export class ProductosModule {}
```

```ts
@Controller('productos')
export class ProductosController {
  @Get() listar() { return this.service.listarConStock(); }
}
```

**Decir:** “Controlador recibe la petición, servicio aplica reglas, repositorio de TypeORM habla con Postgres. El módulo junta esas tres capas”.

---

## 6. Validaciones

**Archivos:** `backend/src/main.ts` (global) y DTOs.

```ts
app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
```

```ts
// producto.dto.ts
@IsString() @MinLength(2) @MaxLength(100) nombre: string;
@IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(100000) precio: number;
@IsInt() @Min(0) stockMinimo: number;
@IsInt() categoriaId: number;
```

```ts
// venta.dto.ts → ReservaPublicaDto
@IsOptional() @IsArray() @ArrayMinSize(1, { message: 'El carrito está vacío' })
@ValidateNested({ each: true }) @Type(() => ItemVentaDto) items: ItemVentaDto[];
```

**Decir:** “El `ValidationPipe` global valida TODOS los DTO antes de entrar al controlador. `whitelist` descarta campos extra y `forbidNonWhitelisted` devuelve error si mandan algo que no debe. Además los ids usan `ParseIntPipe`”.

---

## 7. Reporte PDF

**Archivos:** `reportes.controller.ts`, `common/pdf.ts`, `frontend/src/pages/Reportes.jsx`, `api.js`.

```ts
@Get('ventas')
async ventasPdf(@Res() res: Response) {
  const ventas = await this.ventas.find({ where: { estado: 'Pagada' }, relations: { cliente: true } });
  enviarPdf(res, 'ventas.pdf', {
    titulo: 'Reporte de ventas', columnas: ['N.º', 'Fecha', 'Cliente', 'Total (Bs)'],
    filas: ventas.map(v => [v.id, v.fecha.toLocaleDateString('es-BO'), v.cliente?.nombre ?? '—', v.total.toFixed(2)]),
  });
}
```

```ts
// common/pdf.ts
res.setHeader('Content-Type', 'application/pdf');
res.setHeader('Content-Disposition', `attachment; filename=${archivo}`);
doc.pipe(res);
```

```js
// api.js → blobUrl
const blob = await pedir('GET', ruta, undefined, true)
const url = URL.createObjectURL(blob)
return { url, liberar: () => URL.revokeObjectURL(url) }
```

**Decir:** “El PDF lo genera el backend con `pdfkit`, no el navegador. El frontend pide el mismo endpoint como blob: con `blobUrl()` lo meto en un `iframe` para previsualizar y con `descargar()` disparo la descarga”.

---

## 8. Gráfico estadístico

**Archivos:** `estadisticas.service.ts` → `ventasPorDia`, `masVendidos`; `Dashboard.jsx`.

```ts
const filas = await this.ventas.createQueryBuilder('v')
  .select("to_char(v.fecha, 'YYYY-MM-DD')", 'dia').addSelect('SUM(v.total)', 'total')
  .where("v.estado = 'Pagada'").andWhere('DATE(v.fecha) >= :desde', { desde: enDias(-6) })
  .groupBy('dia').getRawMany();
return Array.from({ length: 7 }, (_, i) => { const dia = enDias(i - 6); return { dia, total: porDia.get(dia) ?? 0 }; });
```

```jsx
<ResponsiveContainer width="100%" height={260}>
  <BarChart data={porDia}><XAxis dataKey="dia" /><YAxis /><Tooltip /><Bar dataKey="total" fill="#1a7a62" /></BarChart>
</ResponsiveContainer>
```

**Decir:** “El backend devuelve datos agregados (7 días y top 5); el frontend solo pinta con Recharts. Incluyo días sin ventas con total 0 para que el gráfico no tenga huecos”.

---

## 9. Contraseña fuerte + bcrypt

**Archivos:** `auth/password.ts`, `auth.service.ts`, `usuario.entity.ts`.

```ts
const reglas = {
  'al menos 8 caracteres': p.length >= 8,
  'una minúscula': /[a-z]/.test(p), 'una mayúscula': /[A-Z]/.test(p),
  'un número': /\d/.test(p), 'un símbolo': /[^A-Za-z0-9]/.test(p),
};
if (puntos === 5 && p.length >= 10) nivel = 'fuerte';
```

```ts
// auth.service.ts → registrar
const { nivel, faltantes } = evaluarPassword(dto.password);
if (nivel === 'débil') throw new BadRequestException(`Contraseña débil. Le falta: ${faltantes.join(', ')}`);
const password = await bcrypt.hash(dto.password, 10);
```

```ts
// usuario.entity.ts
@Column({ select: false }) password: string;   // nunca sale en consultas normales
```

**Decir:** “Hay dos capas: el medidor (`POST /auth/fortaleza`) es informativo para el usuario, y el registro sí rechaza la contraseña débil en el servidor. Guardo el hash con bcrypt coste 10; la columna tiene `select:false` y en login la pido explícitamente con `addSelect`”.

---

## 10. Login, roles y CAPTCHA

**Archivos:** `common/auth.guard.ts`, `common/roles.ts`, `auth/captcha.service.ts`, `Login.jsx`, `app.module.ts`.

```ts
// guard global
if (this.reflector.getAllAndOverride<boolean>('publico', destinos)) return true;
const token = req.headers.authorization?.replace('Bearer ', '');
req.user = await this.jwt.verifyAsync(token);
const roles = this.reflector.getAllAndOverride<Rol[]>('roles', destinos);
if (roles && !roles.includes(req.user.rol)) throw new ForbiddenException('No tiene permiso para esta acción');
```

```ts
// captcha.service.ts
async validar(_id: string, token: string): Promise<boolean> {
  const secret = this.config.get<string>('TURNSTILE_SECRET_KEY');
  if (!secret) return true; // modo desarrollo
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body: new URLSearchParams({ secret, response: token }),
  });
  return (await r.json()).success === true;
}
```

```jsx
// Login.jsx
window.turnstile.render(el, { sitekey: captcha.siteKey, callback: t => setF(x => ({ ...x, captcha: t })) })
```

```ts
// app.module.ts
signOptions: { expiresIn: '8h' }
```

**Decir:** “El guard es global: por defecto todo pide token; `@Publico()` abre login/catálogo y `@Roles()` restringe por rol. El widget de Turnstile se renderiza en el front y su token se valida en el backend contra Cloudflare. Sin clave secreta queda modo desarrollo para no bloquear la demo”.

---

## 11. 3 intentos y bloqueo temporal

**Archivo:** `auth.service.ts` → constantes y `registrarFallo`; `usuario.entity.ts`.

```ts
const MAX_INTENTOS = 3;
const CODIGO_BLOQUEADO = 423;
```

```ts
if (usuario.bloqueadoHasta && usuario.bloqueadoHasta > new Date()) {
  const minutos = Math.ceil((usuario.bloqueadoHasta.getTime() - Date.now()) / 60_000);
  throw new HttpException(`Cuenta bloqueada. Intente nuevamente en ${minutos} min`, CODIGO_BLOQUEADO);
}
```

```ts
const intentos = usuario.intentosFallidos + 1;
if (intentos >= MAX_INTENTOS) {
  const minutos = +(this.config.get('BLOQUEO_MINUTOS') ?? 5);
  await this.usuarios.update(usuario.id, { intentosFallidos: 0, bloqueadoHasta: new Date(Date.now() + minutos * 60_000) });
  throw new HttpException(`Demasiados intentos. Cuenta bloqueada por ${minutos} min`, CODIGO_BLOQUEADO);
}
await this.usuarios.update(usuario.id, { intentosFallidos: intentos });
```

```ts
// login correcto
await this.usuarios.update(usuario.id, { intentosFallidos: 0, bloqueadoHasta: null });
```

**Decir:** “El contador vive en el usuario, no en memoria: sobrevive a reinicios del servidor. Al tercer fallo pongo `bloqueadoHasta` y devuelvo HTTP 423. Un login correcto limpia ambos campos”.

---

## 12. Olvidó su contraseña

**Archivos:** `auth.service.ts` → `olvidePassword`, `validarCodigo`, `restablecerPassword`; `mail.service.ts`.

```ts
const codigo = randomInt(0, 1_000_000).toString().padStart(6, '0');
await this.resets.save(this.resets.create({
  idUsuario: usuario.id,
  codigoHash: await bcrypt.hash(codigo, 10),
  expiraEn: new Date(Date.now() + 10 * 60_000),
}));
await this.mail.enviarCodigoRecuperacion(usuario.email, usuario.nombre, codigo);
return { mensaje: 'Si el correo está registrado, recibirá un código...' };
```

```ts
// mail.service.ts
const response = await fetch('https://api.brevo.com/v3/smtp/email', {
  method: 'POST', headers: { 'api-key': apiKey, 'Content-Type': 'application/json' },
  body: JSON.stringify({ sender: { name: fromName, email: fromEmail }, to: [{ email }], htmlContent: html }),
});
```

```ts
if (reset.intentos >= MAX_INTENTOS_CODIGO) throw new BadRequestException('Demasiados intentos. Solicite un nuevo código');
const ok = await bcrypt.compare(codigo, reset.codigoHash);
```

**Decir:** “El código NO se guarda en texto: se guarda su hash bcrypt y expira en 10 minutos. Se envía por Brevo HTTP; si no hay claves, el servicio lo imprime en consola como fallback. La respuesta es la misma exista o no el correo, para no revelar usuarios registrados. El frontend tiene tres pasos: pedir código, verificarlo y cambiar contraseña”.

---

## 13. Log de acceso

**Archivos:** `log-acceso.entity.ts`, `utilidades.ts` → `datosCliente`, `auth.service.ts`.

```ts
@Entity()
export class LogAcceso {
  @Column({ length: 100 }) usuario: string;
  @Column({ type: 'varchar', length: 10 }) evento: EventoAcceso;
  @Column({ length: 50 }) ip: string;
  @Column({ length: 255 }) navegador: string;
  @CreateDateColumn() fecha: Date;
}
```

```ts
export function datosCliente(req: Request) {
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() || req.ip || 'desconocida';
  return { ip, navegador: (req.headers['user-agent'] ?? 'desconocido').slice(0, 255) };
}
```

```ts
await this.accesos.registrar(email, 'ingreso', ip, navegador);
await this.accesos.registrar(email, 'salida', ip, navegador);
await this.accesos.registrar(usuario.email, 'fallido', ip, navegador);
```

**Decir:** “`main.ts` pone `trust proxy` para leer la IP real detrás de Render/K8s. En login, logout y cada fallo inserto un registro con evento, IP, navegador y fecha automática por `@CreateDateColumn`”.

---

## 14. Mobile

**Archivos:** `frontend/src/styles.css` (media queries) y `Portal.jsx`.

```css
@media(max-width:980px){
  .catalogo-layout{grid-template-columns:1fr}
  .carrito{position:fixed;top:0;right:0;bottom:0;width:min(380px,92vw);
           transform:translateX(105%);transition:transform .25s ease;z-index:45}
  .carrito.abierto{transform:none}
  .cart-backdrop{position:fixed;inset:0;background:rgba(9,40,33,.45);z-index:44}
}
```

```jsx
<aside id="carrito" className={`carrito${carritoAbierto ? ' abierto' : ''}`}>
```

**Decir:** “En escritorio el carrito es `position:sticky` a la derecha; en móvil pasa a `fixed` y se desliza con la clase `abierto`, con un backdrop detrás. El menú lateral también se vuelve horizontal en pantallas chicas”.

---

## 15. Swagger

**Archivo:** `backend/src/main.ts`.

```ts
const config = new DocumentBuilder()
  .setTitle('FarmaGest API').setVersion('1.0').addBearerAuth().build();
SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));
```

```ts
@ApiTags('Productos') @ApiBearerAuth() @Controller('productos')
```

**Decir:** “Cada controlador tiene `@ApiTags` y los DTO generan el esquema. Con `addBearerAuth()` aparece el botón Authorize para probar endpoints con el JWT”.

---

## 16–17. GitHub, Telegram y sitio gratuito

**No es código nuevo:** es entrega + configuración. Muestro:

```js
// frontend/src/api.js
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000'
```

```ts
// backend/src/main.ts
origin: process.env.FRONTEND_URL?.split(',') ?? true
```

**Decir:** “Subí el repo a GitHub, desplegué backend en Render y frontend en Vercel, y envié ambos enlaces por Telegram. La conexión se hace con dos variables: `VITE_API_URL` en el front y `FRONTEND_URL` en el back para CORS”.

---

## 18. Docker

**Archivos:** `backend/Dockerfile`, `docker-compose.yml`.

```dockerfile
FROM node:24-slim AS build
RUN npm ci && npm run build
FROM node:24-slim
COPY --from=build /app/dist ./dist
RUN npm ci --omit=dev
CMD ["node", "dist/main.js"]
```

```yaml
depends_on:
  db:
    condition: service_healthy
healthcheck:
  test: ["CMD-SHELL", "pg_isready -U farma -d farmagest"]
```

**Decir:** “Dockerfile es multi-stage: compilo TypeScript en una etapa y la imagen final solo trae `dist` y dependencias de producción. Compose espera a que Postgres esté sano antes de levantar el backend”.

---

## 19. Kubernetes

**Archivos:** `backend/k8s/deployement.yaml` (nombre con typo), `backend/k8s/service.yaml`, `app.controller.ts`.

```yaml
envFrom:
  - secretRef:
      name: backend-env
readinessProbe:
  httpGet:
    path: /api/health
    port: 3000
```

```yaml
kind: Service
type: LoadBalancer
selector:
  app: backend
ports:
  - port: 3000
    targetPort: 3000
```

```ts
@Get(['health', 'healt', 'api/health'])
health() { return { status: 'ok', pod: hostname() }; }
```

**Decir:** “El Deployment inyecta variables desde el Secret `backend-env` y usa `/api/health` como readiness probe. El Service `LoadBalancer` expone el puerto 3000. Ojo: la imagen `proy-backend:v1` debe existir dentro del clúster (`eval $(minikube docker-env)` antes de builds)”.

---

## 20. Agente inteligente (opcional)

**Archivos:** `agente.module.ts`, `agente.controller.ts`, `agente.service.ts`, `app.module.ts`.

```ts
@ApiTags('Agente inteligente') @ApiBearerAuth() @Roles('Dueño', 'Regente')
@Controller('agente')
export class AgenteController {
  @Post('consultar') consultar(@Body() dto: ConsultaDto) { return this.service.consultar(dto.pregunta); }
}
```

```ts
const { stockBajo, porVencer } = await this.inventario.alertas();
const clave = this.config.get<string>('ANTHROPIC_API_KEY');
if (!clave) return { respuesta: this.respuestaSimple(stockBajo, porVencer), origen: 'reglas' };

const r = await fetch('https://api.anthropic.com/v1/messages', { ... });
return { respuesta: datos.content?.[0]?.text ?? '', origen: 'claude' };
```

```ts
// app.module.ts imports
VentasModule, EstadisticasModule, ReportesModule, AgenteModule,
```

**Decir:** “El agente no inventa datos: primero llama a `inventario.alertas()` y manda ese contexto real a Claude. Si no hay API key, responde con una regla simple para que la demo siempre funcione. Está protegido por `@Roles('Dueño','Regente')` y registrado en `AppModule`”.

---

## Extra: catálogo público + carrito de reservas

**Archivos:** `ventas.controller.ts`, `ventas.service.ts`, `Catalogo.jsx`, `Portal.jsx`.

```ts
@Publico() @Get('catalogo')
catalogo() { return this.service.catalogoPublico(); }

@Publico() @Post('reservar')
reservar(@Body() dto: ReservaPublicaDto) { return this.service.crearReservaPublica(dto); }
```

```ts
const expira = new Date(Date.now() + 2 * 60 * 60 * 1000);
const venta = this.ventas.create({
  estado: 'Reservada', clienteNombre: nombre, clienteTelefono: telefono,
  reservaExpira: expira, detalles,
});
```

```js
// Catalogo.jsx
const r = await api.post('/ventas/reservar', {
  nombre: form.nombre.trim(), telefono: form.telefono.trim(),
  items: items.map(i => ({ productoId: i.producto.id, cantidad: i.cantidad })),
})
```

**Decir:** “El carrito del cliente manda solo `productoId` y `cantidad`; el backend toma el precio de la BD, valida stock y guarda una sola reserva con varios `detalles`. No descuenta stock hasta que el personal llama a `PATCH /ventas/:id/entregar`, que lo hace con FEFO dentro de una transacción”.

---

## Cómo responder cuando te digan “muéstralo”

Usa siempre este orden en voz alta:

1. **“Está en este archivo”** ( abre el archivo ).
2. **“La función se llama X”** ( ve al símbolo ).
3. **“Aquí entra la petición / aquí valido / aquí guardo”** ( señala las 2–3 líneas ).
4. **“El resultado es ...”** ( mensaje de error o JSON que devuelve ).

Ejemplo listo para el punto 11:

> “En `auth.service.ts`, función `registrarFallo`: sumo `intentosFallidos`, si llega a 3 guardo `bloqueadoHasta` con `BLOQUEO_MINUTOS` y tiro `HttpException` con código 423. Si entra correcto, en `login` limpio contador y bloqueo. El campo está en `usuario.entity.ts`, así que el bloqueo sobrevive a un reinicio”.
