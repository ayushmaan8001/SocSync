import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

/** Development transport smoke-test only. No product events or tenant channels are exposed. */
@WebSocketGateway({ path: '/ws' })
export class DiagnosticGateway {
  @SubscribeMessage('ping')
  ping(): { event: 'pong'; data: { time: string } } {
    return { event: 'pong', data: { time: new Date().toISOString() } };
  }
}
