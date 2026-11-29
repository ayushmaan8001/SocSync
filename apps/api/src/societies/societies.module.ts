import { Module } from '@nestjs/common';
import { SocietiesController } from './societies.controller.js';
import { SocietiesService } from './societies.service.js';

@Module({ controllers: [SocietiesController], providers: [SocietiesService], exports: [SocietiesService] })
export class SocietiesModule {}
