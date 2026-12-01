import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PermissionGuard, SessionGuard, CsrfGuard, BootstrapCsrfGuard } from './auth.guards.js';

@Global()
@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionGuard,
    CsrfGuard,
    PermissionGuard,
    BootstrapCsrfGuard,
  ],
  exports: [AuthService, SessionGuard, CsrfGuard, PermissionGuard, BootstrapCsrfGuard],
})
export class AuthModule {}
