import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // The landing calls this API server-to-server (no CORS needed), but we allow
  // the configured browser origins too — handy for local dev / direct calls.
  const origins = (
    process.env.CORS_ORIGINS ??
    'https://salut.bown.at,http://localhost:4200,http://localhost:4000'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({ origin: origins, methods: ['GET', 'POST'] });

  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
  console.log(`salut-api listening on http://0.0.0.0:${port}`);
}

void bootstrap();
