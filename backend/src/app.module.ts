import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AgenteModule } from './agente/agente.module';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { Categoria } from './categorias/categoria.entity';
import { CategoriasModule } from './categorias/categorias.module';
import { Cliente } from './clientes/cliente.entity';
import { ClientesModule } from './clientes/clientes.module';
import { AuthGuard } from './common/auth.guard';
import { EstadisticasModule } from './estadisticas/estadisticas.module';
import { InventarioModule } from './inventario/inventario.module';
import { Lote } from './inventario/lote.entity';
import { LogAccesoModule } from './log-acceso/log-acceso.module';
import { Producto } from './productos/producto.entity';
import { ProductosModule } from './productos/productos.module';
import { Proveedor } from './proveedores/proveedor.entity';
import { ProveedoresModule } from './proveedores/proveedores.module';
import { ReportesModule } from './reportes/reportes.module';
import { SeedService } from './seed.service';
import { Usuario } from './usuarios/usuario.entity';
import { UsuariosModule } from './usuarios/usuarios.module';
import { VentasModule } from './ventas/ventas.module';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // lee el archivo .env

    // ConexiÃ³n a PostgreSQL
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => {
        const url = c.get<string>("DATABASE_URL");
        return {
          type: 'postgres' as const,
          ...(url ?{ url}:{
            host: c.get<string>('DB_HOST') ?? 'localhost',
            port: +(c.get('DB_PORT') ?? 5432),
            username: c.get<string>('DB_USER') ?? 'postgres',
            password: c.get<string>('DB_PASSWORD') ?? '',
            database: c.get<string>('DB_NAME') ?? 'farmagest',
          }),
          ssl: c.get<string>("DB_SSL") ==="true",
          autoLoadEntities: true,
          synchronize: c.get('DB_SYNC') === 'true', 
        }   
      },
    }),

    // Firma y verifica los tokens de sesiÃ³n
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({ secret: c.get('JWT_SECRET') ?? 'secreto-de-desarrollo', signOptions: { expiresIn: '8h' } }),
    }),

    AuthModule, UsuariosModule, LogAccesoModule,
    CategoriasModule, ProductosModule, InventarioModule, ProveedoresModule, ClientesModule,
    VentasModule, EstadisticasModule, ReportesModule, AgenteModule,
    TypeOrmModule.forFeature([Usuario, Categoria, Producto, Lote, Proveedor, Cliente]),
  ],
  controllers: [AppController],
  providers: [
    { provide: APP_GUARD, useClass: AuthGuard }, // protege todas las rutas por defecto
    SeedService,
  ],
})
export class AppModule {}
