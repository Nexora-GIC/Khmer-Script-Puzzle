import { Module } from '@nestjs/common';

import { AuthController } from './auth.controller';

// login/logout/me/register, parent login by code
@Module({ controllers: [AuthController] })
export class AuthModule {}
