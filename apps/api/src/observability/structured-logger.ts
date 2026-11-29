import { Injectable, LoggerService } from '@nestjs/common';
import pino, { Logger as PinoLogger } from 'pino';

@Injectable()
export class StructuredLogger implements LoggerService {
  private readonly logger: PinoLogger = pino({
    level: process.env.LOG_LEVEL ?? 'info',
    redact: {
      paths: ['req.headers.cookie', 'req.headers.authorization', 'password', 'token', 'visitorToken'],
      censor: '[REDACTED]',
    },
    base: { service: 'socsync-api' },
    ...(process.env.NODE_ENV === 'development'
      ? { transport: { target: 'pino-pretty', options: { colorize: true, singleLine: true } } }
      : {}),
  });

  log(message: unknown, ...optionalParams: unknown[]): void {
    this.write('info', message, optionalParams);
  }

  error(message: unknown, ...optionalParams: unknown[]): void {
    this.write('error', message, optionalParams);
  }

  warn(message: unknown, ...optionalParams: unknown[]): void {
    this.write('warn', message, optionalParams);
  }

  debug(message: unknown, ...optionalParams: unknown[]): void {
    this.write('debug', message, optionalParams);
  }

  verbose(message: unknown, ...optionalParams: unknown[]): void {
    this.write('trace', message, optionalParams);
  }

  fatal(message: unknown, ...optionalParams: unknown[]): void {
    this.write('fatal', message, optionalParams);
  }

  http(fields: Record<string, string | number | undefined>): void {
    this.logger.info(fields, 'http request completed');
  }

  private write(level: 'info' | 'error' | 'warn' | 'debug' | 'trace' | 'fatal', message: unknown, params: unknown[]): void {
    const context = params.find((parameter) => typeof parameter === 'string');
    const fields = typeof context === 'string' ? { context } : {};
    this.logger[level](fields, message instanceof Error ? message.message : String(message));
  }
}
