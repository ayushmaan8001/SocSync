import { ForbiddenException } from '@nestjs/common';
import { AuthorizationPrincipal } from './auth.schemas.js';

export function assertSocietyScope(principal: AuthorizationPrincipal, requestedSocietyId: string): void {
  if (requestedSocietyId !== principal.societyId) {
    throw new ForbiddenException('Society access denied');
  }
}
