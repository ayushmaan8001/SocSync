import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { HealthService } from './health.service.js';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get('live')
  @ApiOperation({ summary: 'Process liveness' })
  @ApiResponse({ status: 200, description: 'API process is alive.' })
  live(): { status: 'ok' } {
    return this.health.live();
  }

  @Get('ready')
  @ApiOperation({ summary: 'PostgreSQL and Valkey readiness' })
  @ApiResponse({ status: 200, description: 'Required local dependencies are available.' })
  @ApiResponse({ status: 503, description: 'A required dependency is unavailable.' })
  async ready(@Res({ passthrough: true }) reply: FastifyReply): Promise<unknown> {
    const result = await this.health.ready();
    if (result.status !== 'ready') {
      reply.status(HttpStatus.SERVICE_UNAVAILABLE);
    }
    return result;
  }
}
