import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { notBuilt } from '../common/not-built';
import { LoginDto, MeDto, ParentLoginDto, RegisterDto } from './auth.dto';

/**
 * Login keeps an httpOnly cookie named `session` (page scripts can't read it).
 * Children have no login: they play on the teacher's logged-in device.
 */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  @Post('register')
  @ApiOperation({ summary: 'Teacher creates an account and is logged in' })
  @ApiCreatedResponse({ type: MeDto })
  @ApiConflictResponse({ description: 'Email already used' })
  register(@Body() body: RegisterDto): Promise<MeDto> {
    return notBuilt();
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Teacher logs in (sets the session cookie)' })
  @ApiOkResponse({ type: MeDto })
  @ApiUnauthorizedResponse({ description: 'Wrong email or password' })
  login(@Body() body: LoginDto): Promise<MeDto> {
    return notBuilt();
  }

  @Post('parent')
  @HttpCode(200)
  @ApiOperation({ summary: 'Parent logs in with the code from the teacher (sees one child only)' })
  @ApiOkResponse({ type: MeDto })
  @ApiUnauthorizedResponse({ description: 'Unknown code' })
  parent(@Body() body: ParentLoginDto): Promise<MeDto> {
    return notBuilt();
  }

  @Post('logout')
  @HttpCode(204)
  @ApiCookieAuth('session')
  @ApiOperation({ summary: 'Clears the session cookie' })
  @ApiNoContentResponse()
  logout(): Promise<void> {
    return notBuilt();
  }

  @Get('me')
  @ApiCookieAuth('session')
  @ApiOperation({ summary: 'Who is logged in' })
  @ApiOkResponse({ type: MeDto })
  @ApiUnauthorizedResponse({ description: 'Not logged in' })
  me(): Promise<MeDto> {
    return notBuilt();
  }
}
