import 'reflect-metadata';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { WsAdapter } from '@nestjs/platform-ws';
import { AppModule } from './app.module.js';
import { StructuredLogger } from './observability/structured-logger.js';
import { ApiExceptionFilter } from './common/api-exception.filter.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ trustProxy: false }),
    { bufferLogs: true, bodyParser: true },
  );

  app.useLogger(app.get(StructuredLogger));
  app.enableShutdownHooks();
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new ApiExceptionFilter());
  app.enableCors({
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'Idempotency-Key'],
  });
  app.useWebSocketAdapter(new WsAdapter(app));

  const openApi = new DocumentBuilder()
    .setTitle('SocSync API')
    .setDescription('SocSync synthetic backend prototype. P1-P10 business routes are implemented in source. Database-backed integration and end-to-end business workflows have not yet been verified.')
    .setVersion('1.0')
    .addCookieAuth('socsync_session')
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, openApi));

  const fastify = app.getHttpAdapter().getInstance();
  const requestStartedAt = new WeakMap<object, number>();
  fastify.addHook('onRequest', (request, _reply, done) => {
    requestStartedAt.set(request, performance.now());
    done();
  });
  fastify.addHook('onResponse', (request, reply, done) => {
    const startedAt = requestStartedAt.get(request) ?? performance.now();
    app.get(StructuredLogger).http({
      requestId: request.id,
      method: request.method,
      path: request.url.split('?')[0],
      statusCode: reply.statusCode,
      durationMs: Math.round((performance.now() - startedAt) * 100) / 100,
    });
    done();
  });

  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
