import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { TeacherId } from '../auth/auth.decorators';
import { AttemptResultDto, CreateAttemptDto, SessionDto, StartSessionDto } from './play.dto';
import { PlayService } from './play.service';

/**
 * Teacher's logged-in device; the child taps their avatar → POST /sessions.
 * The api keeps the current question (sessions.current_question); the web only sends answers.
 */
@ApiTags('play')
@ApiCookieAuth('session')
@ApiUnauthorizedResponse({ description: 'Not logged in' })
@Controller()
export class PlayController {
  constructor(private readonly play: PlayService) {}

  @Post('sessions')
  @ApiOperation({ summary: 'Child starts playing → first question' })
  @ApiCreatedResponse({ type: SessionDto })
  @ApiForbiddenResponse({ description: 'No parent consent yet' })
  @ApiNotFoundResponse({ description: "Child not in the teacher's classes" })
  @ApiServiceUnavailableResponse({ description: 'Engine down: show "try again"' })
  start(@TeacherId() teacherId: string, @Body() body: StartSessionDto): Promise<SessionDto> {
    return this.play.start(teacherId, body);
  }

  @Post('sessions/:id/end')
  @HttpCode(204)
  @ApiOperation({ summary: 'Child stops playing' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  end(@TeacherId() teacherId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.play.end(teacherId, id);
  }

  @Post('attempts')
  @HttpCode(200)
  @ApiOperation({ summary: 'Send one answer → right/wrong + next question (checked by the engine, saved)' })
  @ApiOkResponse({ type: AttemptResultDto })
  @ApiNotFoundResponse({ description: 'Session not found or already ended' })
  @ApiServiceUnavailableResponse({ description: 'Engine down: answer not checked, show "try again"' })
  answer(@TeacherId() teacherId: string, @Body() body: CreateAttemptDto): Promise<AttemptResultDto> {
    return this.play.answer(teacherId, body);
  }
}
