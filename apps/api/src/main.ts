import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { env } from './config/env';

async function bootstrap() {
  const config = env();
  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  app.enableCors({ origin: config.WEB_ORIGIN.split(','), credentials: true });
  app.enableShutdownHooks();
  await app.listen(config.API_PORT);
  console.log(`API listening on http://localhost:${config.API_PORT}`);
}
bootstrap();
