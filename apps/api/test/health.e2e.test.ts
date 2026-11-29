import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { WsAdapter } from '@nestjs/platform-ws';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

process.env.NODE_ENV ??= 'test';
process.env.DATABASE_URL ??= 'postgresql://socsync:local-test-only@127.0.0.1:5433/socsync_dev';
process.env.VALKEY_URL ??= 'redis://127.0.0.1:6380';
process.env.WEB_ORIGIN ??= 'http://localhost:3000';

describe('API health foundation', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), { logger: false });
    app.setGlobalPrefix('api/v1');
    app.useWebSocketAdapter(new WsAdapter(app));
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('returns a live response without requiring external dependencies', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/health/live')
      .expect(200);

    expect(response.body).toEqual({ status: 'ok' });
  });

  it('rejects unauthenticated access to a society-scoped API route', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/societies/00000000-0000-4000-8000-000000000001/structure')
      .expect(401);
  });
});
