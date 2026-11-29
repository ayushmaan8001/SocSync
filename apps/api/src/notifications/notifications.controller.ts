import{BadRequestException,Controller,Get,Param,Patch,Query,Req,UseGuards}from'@nestjs/common';import{ApiTags}from'@nestjs/swagger';import{z}from'zod';import{AuthenticatedRequest,CsrfGuard,PermissionGuard,SessionGuard}from'../auth/auth.guards.js';import{RequirePermission}from'../auth/permission.decorator.js';import{assertSocietyScope}from'../auth/tenant-scope.js';import{NotificationsService}from'./notifications.service.js';
const page=z.object({limit:z.coerce.number().int().min(1).max(100).default(50),offset:z.coerce.number().int().min(0).max(10000).default(0)});
@ApiTags('notifications')@Controller('societies/:societyId/notifications')@UseGuards(SessionGuard,PermissionGuard)export class NotificationsController{constructor(private readonly svc:NotificationsService){}
 @Get()@RequirePermission('society.read')list(@Param('societyId')id:string,@Query()q:unknown,@Req()r:AuthenticatedRequest){this.scope(id,r);const x=page.safeParse(q);if(!x.success)throw new BadRequestException('Invalid pagination');return this.svc.list(r.principal,x.data.limit,x.data.offset);}
 @Patch(':notificationId/read')@UseGuards(CsrfGuard)@RequirePermission('society.read')read(@Param('societyId')id:string,@Param('notificationId')n:string,@Req()r:AuthenticatedRequest){this.scope(id,r);return this.svc.read(r.principal,n);}
 private scope(id:string,r:AuthenticatedRequest){assertSocietyScope(r.principal,id);}}

