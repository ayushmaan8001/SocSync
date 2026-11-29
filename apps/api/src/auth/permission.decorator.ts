import { SetMetadata } from '@nestjs/common';

export const REQUIRED_PERMISSION = 'socsync:required-permission';
export type PermissionCode = string;

export const RequirePermission = (permission: PermissionCode) => SetMetadata(REQUIRED_PERMISSION, permission);
