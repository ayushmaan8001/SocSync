import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<FastifyRequest>();
    const reply = http.getResponse<FastifyReply>();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const body = exception instanceof HttpException ? exception.getResponse() : null;
    const details = typeof body === 'object' && body !== null ? body as Record<string, unknown> : {};
    const code = typeof details.code === 'string' ? details.code : codeForStatus(status);
    const message = status >= 500
      ? 'Internal server error'
      : typeof details.message === 'string'
        ? details.message
        : statusMessage(status);

    reply.status(status).send({
      error: {
        code,
        message,
        ...(Array.isArray(details.issues) ? { details: { issues: details.issues } } : {}),
      },
      requestId: request.id,
    });
  }
}

export function codeForStatus(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST: return 'VALIDATION_ERROR';
    case HttpStatus.UNAUTHORIZED: return 'AUTHENTICATION_REQUIRED';
    case HttpStatus.FORBIDDEN: return 'PERMISSION_DENIED';
    case HttpStatus.NOT_FOUND: return 'NOT_FOUND';
    case HttpStatus.CONFLICT: return 'CONFLICT';
    case HttpStatus.TOO_MANY_REQUESTS: return 'RATE_LIMITED';
    default: return 'REQUEST_FAILED';
  }
}

function statusMessage(status: number): string {
  if (status === HttpStatus.UNAUTHORIZED) return 'Authentication required';
  if (status === HttpStatus.FORBIDDEN) return 'Permission denied';
  if (status === HttpStatus.NOT_FOUND) return 'Resource not found';
  if (status === HttpStatus.CONFLICT) return 'Request conflicts with current resource state';
  if (status === HttpStatus.TOO_MANY_REQUESTS) return 'Too many requests';
  return 'Request could not be completed';
}
