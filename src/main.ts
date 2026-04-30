import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { VERSION_NEUTRAL, VersioningType } from '@nestjs/common';
import { HttpExceptionFilter } from './common/filters/http-exception/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter()
  );

  //swagger documentation
  const config = new DocumentBuilder()
    .setTitle('NestJS 101')
    .setDescription('The NestJS 101 API description')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'access-token',
    )
    .setVersion('1.0')
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, documentFactory);

  //versioning
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: VERSION_NEUTRAL
  });

  //global filter
  app.useGlobalFilters(new HttpExceptionFilter());

  //app listen port
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
  console.log(app.getHttpAdapter().getInstance().printRoutes?.());
}
bootstrap();
