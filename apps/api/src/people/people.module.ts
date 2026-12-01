import { Module } from '@nestjs/common';
import { PeopleController, PasswordSetupController } from './people.controller.js';
import { PeopleService } from './people.service.js';
@Module({ controllers: [PeopleController, PasswordSetupController], providers: [PeopleService] })
export class PeopleModule {}
