import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UsePipes } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { TeacherId } from '../auth/auth.decorators';
import { validate } from '../common/validation';
import { ClassDto, CreateClassDto, UpdateClassDto } from './classes.dto';
import { ClassesService } from './classes.service';

/** Teacher only, and only their own classes (someone else's class → 404). */
@ApiTags('classes')
@ApiCookieAuth('session')
@ApiUnauthorizedResponse({ description: 'Not logged in' })
@ApiForbiddenResponse({ description: 'Logged in as a parent' })
@Controller('classes')
@UsePipes(validate)
export class ClassesController {
  constructor(private readonly classes: ClassesService) {}

  @Get()
  @ApiOperation({ summary: "The logged-in teacher's classes" })
  @ApiOkResponse({ type: [ClassDto] })
  list(@TeacherId() teacherId: string): Promise<ClassDto[]> {
    return this.classes.list(teacherId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a class' })
  @ApiCreatedResponse({ type: ClassDto })
  create(@TeacherId() teacherId: string, @Body() body: CreateClassDto): Promise<ClassDto> {
    return this.classes.create(teacherId, body);
  }

  @Get(':id')
  @ApiOkResponse({ type: ClassDto })
  @ApiNotFoundResponse()
  get(@TeacherId() teacherId: string, @Param('id', ParseUUIDPipe) id: string): Promise<ClassDto> {
    return this.classes.get(teacherId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Rename a class' })
  @ApiOkResponse({ type: ClassDto })
  @ApiNotFoundResponse()
  update(
    @TeacherId() teacherId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateClassDto,
  ): Promise<ClassDto> {
    return this.classes.update(teacherId, id, body);
  }
}
