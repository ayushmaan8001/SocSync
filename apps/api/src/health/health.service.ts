import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { Redis } from 'ioredis';
import { PG_POOL, VALKEY_CLIENT } from '../database/database.module.js';

export interface ReadinessResult {
  status: 'ready' | 'unavailable';
  checks: {
    database: 'up' | 'down';
    valkey: 'up' | 'down';
  };
}

@Injectable()
export class HealthService {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    @Inject(VALKEY_CLIENT) private readonly valkey: Redis,
  ) {}

  live(): { status: 'ok' } {
    return { status: 'ok' };
  }

  async ready(): Promise<ReadinessResult> {
    const [database, valkey] = await Promise.all([
      this.pool.query('SELECT 1').then(() => 'up' as const).catch(() => 'down' as const),
      this.valkey.ping().then(() => 'up' as const).catch(() => 'down' as const),
    ]);
    return {
      status: database === 'up' && valkey === 'up' ? 'ready' : 'unavailable',
      checks: { database, valkey },
    };
  }
}
