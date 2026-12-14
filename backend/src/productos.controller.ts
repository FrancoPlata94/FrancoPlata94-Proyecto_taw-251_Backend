import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common'

let productos = [
  { id: 'p1', nombre: 'Paracetamol 500 mg', cat: 'Analgésicos', precio: 1.5, minimo: 20, activo: true },
  { id: 'p2', nombre: 'Ibuprofeno 400 mg', cat: 'Analgésicos', precio: 2.2, minimo: 15, activo: true },
]

@Controller('productos')
export class ProductosController {
  @Get() listar() { return productos }
  @Post() crear(@Body() p: any) { const n = { ...p, id: 'p' + Date.now(), activo: true }; productos.push(n); return n }
  @Patch(':id') editar(@Param('id') id: string, @Body() p: any) { productos = productos.map(x => (x.id === id ? { ...x, ...p } : x)); return productos.find(x => x.id === id) }
  // Eliminación lógica: no se borra, se desactiva
  @Delete(':id') desactivar(@Param('id') id: string) { productos = productos.map(x => (x.id === id ? { ...x, activo: false } : x)); return { ok: true } }
}
