import { Body, Controller, Get, HttpCode, Post, Req, Res, UnauthorizedException, UsePipes } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { validate } from '../common/validation';
import { Auth, CurrentAuth, ParentAllowed, Public } from './auth.decorators';
import { LoginDto, MeDto, ParentLoginDto, RegisterDto } from './auth.dto';
import { AuthService, NewLogin } from './auth.service';
import { LoginLimiter } from './login-limiter';

/**
 * Login keeps an httpOnly cookie named `session` (page scripts can't read it).
 * Children have no login: they play on the teacher's logged-in device.
 */
@ApiTags('auth')
@Controller('auth')
@UsePipes(validate)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly limiter: LoginLimiter,
  ) {}

  @Post('register')
  @Public()
  @ApiOperation({ summary: 'Teacher creates an account and is logged in' })
  @ApiCreatedResponse({ type: MeDto })
  @ApiConflictResponse({ description: 'Email already used' })
  async register(@Body() body: RegisterDto, @Res({ passthrough: true }) reply: FastifyReply): Promise<MeDto> {
    return setCookie(reply, await this.auth.register(body));
  }

  @Post('login')
  @Public()
  @HttpCode(200)
  @ApiOperation({ summary: 'Teacher logs in (sets the session cookie)' })
  @ApiOkResponse({ type: MeDto })
  @ApiUnauthorizedResponse({ description: 'Wrong email or password' })
  @ApiTooManyRequestsResponse({ description: 'Too many wrong tries from this network: wait 15 minutes' })
  async login(
    @Body() body: LoginDto,
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<MeDto> {
    this.limiter.check(req.ip);
    const login = await this.auth.login(body);
    if (!login) {
      this.limiter.failed(req.ip);
      throw new UnauthorizedException('Wrong email or password');
    }
    return setCookie(reply, login);
  }

  @Post('parent')
  @Public()
  @HttpCode(200)
  @ApiOperation({ summary: 'Parent logs in with the code from the teacher (sees one child only)' })
  @ApiOkResponse({ type: MeDto })
  @ApiUnauthorizedResponse({ description: 'Unknown code' })
  @ApiTooManyRequestsResponse({ description: 'Too many wrong tries from this network: wait 15 minutes' })
  async parent(
    @Body() body: ParentLoginDto,
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<MeDto> {
    this.limiter.check(req.ip);
    const login = await this.auth.parentLogin(body.code);
    if (!login) {
      this.limiter.failed(req.ip);
      throw new UnauthorizedException('Unknown code');
    }
    return setCookie(reply, login);
  }

  @Post('logout')
  @Public()
  @HttpCode(204)
  @ApiOperation({ summary: 'Ends this login and clears the cookie (fine to call when logged out)' })
  @ApiNoContentResponse()
  async logout(@Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply): Promise<void> {
    await this.auth.logout(req.cookies?.[AuthService.COOKIE]);
    reply.clearCookie(AuthService.COOKIE, { path: '/' });
  }

  @Get('me')
  @ParentAllowed()
  @ApiCookieAuth('session')
  @ApiOperation({ summary: 'Who is logged in' })
  @ApiOkResponse({ type: MeDto })
  @ApiUnauthorizedResponse({ description: 'Not logged in' })
  me(@CurrentAuth() auth: Auth): Promise<MeDto> {
    return this.auth.me(auth);
  }
}

function setCookie(reply: FastifyReply, login: NewLogin): MeDto {
  reply.setCookie(AuthService.COOKIE, login.token, AuthService.cookieOptions());
  return login.me;
}
