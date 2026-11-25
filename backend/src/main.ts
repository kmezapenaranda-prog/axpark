process.env.TZ = 'America/Bogota';

import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { BadRequestException, ValidationError, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { DateFormatterInterceptor } from './common/interceptors/date-formatter.interceptor';
import { UniqueViolationFilter } from './common/db-errors';
import { EmptyToNullInterceptor } from './common/interceptors/empty-to-null.interceptor';
import { validationMessages } from './common/validation-messages';

const isProduction = process.env.NODE_ENV === 'production';

/** En producción no se arranca con secretos de ejemplo: mejor fallar que quedar expuesto. */
function assertProductionConfig() {
  if (!isProduction) return;
  const secret = process.env.JWT_SECRET ?? '';
  if (secret.length < 32 || secret === 'changeme') {
    throw new Error('JWT_SECRET debe tener al menos 32 caracteres y no ser "changeme" en producción.');
  }
  if (!process.env.CORS_ORIGIN) {
    throw new Error('CORS_ORIGIN es obligatorio en producción (URL del frontend).');
  }
}

/** Cabeceras de seguridad básicas para todas las respuestas de la API. */
function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (isProduction) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
}

async function bootstrap() {
  assertProductionConfig();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.disable('x-powered-by');
  app.use(securityHeaders);
  const corsOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:3001')
    .split(',')
    .map((origin) => origin.trim());
  app.enableCors({ origin: corsOrigins });
  // whitelist: los campos que no están en el formulario esperado se descartan.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      // Un solo mensaje por campo; si falta, gana el "es obligatorio" (escrito en español).
      exceptionFactory: (errors: ValidationError[]) => new BadRequestException(validationMessages(errors)),
    }),
  );
  app.useGlobalInterceptors(new EmptyToNullInterceptor(), new DateFormatterInterceptor());
  app.useGlobalFilters(new UniqueViolationFilter(app.get(HttpAdapterHost).httpAdapter));

  // La guía de la API solo se publica fuera de producción (o si se pide con ENABLE_DOCS=true).
  const docsEnabled = !isProduction || process.env.ENABLE_DOCS === 'true';
  if (docsEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('AxPark API')
      .setDescription('API de gestión de parqueaderos')
      .setVersion('1.0')
      .addBearerAuth()
      .addApiKey({ type: 'apiKey', name: 'x-detector-key', in: 'header' }, 'detector-key')
      .build();
    const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, swaggerDocument);
  }

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`AxPark API corriendo en http://localhost:${port}`);
  if (docsEnabled) console.log(`Documentación Swagger en http://localhost:${port}/docs`);
}
bootstrap();
