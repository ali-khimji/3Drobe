import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as express from 'express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();

  // Serve static HTML pages from /public folder
 app.use(
  '/public',
  express.static(join(process.cwd(), 'src', 'backend', 'public')),
);


  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
    }),
  );

  // Swagger setup
  const config = new DocumentBuilder()
    .setTitle('3Drobe API')
    .setDescription('API documentation for 3Drobe backend')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

    // eslint-disable-next-line @typescript-eslint/no-var-requires
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('swagger', app, document);

  await app.listen(3000, '0.0.0.0');
  console.log(`🚀 Backend running on port ${process.env.PORT ?? 3000}`);
  console.log(`📚 Swagger available at /swagger`);
}
bootstrap();
