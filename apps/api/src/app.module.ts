import { Module } from '@nestjs/common';
import { PeopleModule } from './people/people.module.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { z } from 'zod';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { StructuredLogger } from './observability/structured-logger.js';
import { DiagnosticGateway } from './realtime/diagnostic.gateway.js';
import { SocietiesModule } from './societies/societies.module.js';
import { HouseholdsModule } from './households/households.module.js';
import { AnnouncementsModule } from './announcements/announcements.module.js';
import { ComplaintsModule } from './complaints/complaints.module.js';
import { WorkOrdersModule } from './work-orders/work-orders.module.js';
import { FinanceModule } from './finance/finance.module.js';
import { VisitorsModule } from './visitors/visitors.module.js';
import { AmenitiesModule } from './amenities/amenities.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().url(),
  VALKEY_URL: z.string().url(),
  WEB_ORIGIN: z.string().url().default('http://localhost:3000'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
      validate: (environment: Record<string, unknown>) => environmentSchema.parse(environment),
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const valkey = new URL(config.getOrThrow<string>('VALKEY_URL'));
        return {
          connection: {
            host: valkey.hostname,
            port: Number(valkey.port || 6379),
            ...(valkey.username ? { username: decodeURIComponent(valkey.username) } : {}),
            ...(valkey.password ? { password: decodeURIComponent(valkey.password) } : {}),
            ...(valkey.pathname.length > 1 ? { db: Number(valkey.pathname.slice(1)) } : {}),
            maxRetriesPerRequest: null,
          },
        };
      },
    }),
    DatabaseModule,
    HealthModule,
    AuthModule,
    SocietiesModule,
    HouseholdsModule,
    AnnouncementsModule,
    ComplaintsModule,
    WorkOrdersModule,
    FinanceModule,
    VisitorsModule,
    AmenitiesModule,
    NotificationsModule,
    PeopleModule,
  ],
  providers: [StructuredLogger, DiagnosticGateway],
})
export class AppModule {}
