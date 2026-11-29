import { Global, Logger, Module, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { Redis } from 'ioredis';
import * as schema from './schema/index.js';

export const PG_POOL = Symbol('PG_POOL');
export const DRIZZLE_DB = Symbol('DRIZZLE_DB');
export const VALKEY_CLIENT = Symbol('VALKEY_CLIENT');
const valkeyLogger = new Logger('ValkeyClient');

class DatabaseLifecycle implements OnApplicationShutdown {
  constructor(private readonly pool: Pool, private readonly redis: Redis) {}

  async onApplicationShutdown(): Promise<void> {
    this.redis.disconnect();
    await this.pool.end();
  }
}

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => new Pool({
        connectionString: config.getOrThrow<string>('DATABASE_URL'),
        connectionTimeoutMillis: 3000,
      }),
    },
    {
      provide: DRIZZLE_DB,
      inject: [PG_POOL],
      useFactory: (pool: Pool): NodePgDatabase<typeof schema> => drizzle(pool, { schema }),
    },
    {
      provide: VALKEY_CLIENT,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const client = new Redis(config.getOrThrow<string>('VALKEY_URL'), {
          maxRetriesPerRequest: 1,
          connectTimeout: 3000,
          retryStrategy: (times) => times > 1 ? null : 250,
          enableOfflineQueue: true,
        });
        client.on('error', (error: NodeJS.ErrnoException) => {
          // ioredis requires an error listener; log only the error code so connection
          // details or credentials cannot leak into logs when the dependency is down.
          valkeyLogger.warn(`Valkey client error${error.code ? ` (${error.code})` : ''}`);
        });
        return client;
      },
    },
    {
      provide: DatabaseLifecycle,
      inject: [PG_POOL, VALKEY_CLIENT],
      useFactory: (pool: Pool, redis: Redis) => new DatabaseLifecycle(pool, redis),
    },
  ],
  exports: [PG_POOL, DRIZZLE_DB, VALKEY_CLIENT],
})
export class DatabaseModule {}
