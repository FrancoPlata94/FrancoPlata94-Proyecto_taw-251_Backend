import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', true); // para leer la IP real detrás de Docker/Kubernetes

  app.enableCors({
    origin: process.env.FRONTEND_URL?.split(',') ?? true,
    exposedHeaders: ['Content-Disposition'],
  });

  // Validación automática de todos los DTO (punto 6 de la rúbrica)
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  // Documentación Swagger en /api/docs (punto 15)
  const config = new DocumentBuilder()
    .setTitle('FarmaGest API')
    .setDescription('API del Sistema Web de Gestión para Farmacia')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
