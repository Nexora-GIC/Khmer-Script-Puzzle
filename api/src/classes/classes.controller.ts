import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { notBuilt } from '../common/not-built';
import { ClassDto, CreateClassDto, UpdateClassDto } from './classes.dto';

/** Teacher only, and only their own classes (someone else's class → 404). */
@ApiTags('classes')
@ApiCookieAuth('session')
@Controller('classes')
export class ClassesController {
  @Get()
  @ApiOperation({ summary: "The logged-in teacher's classes" })
  @ApiOkResponse({ type: [ClassDto] })
  list(): Promise<ClassDto[]> {
    return notBuilt();
  }

  @Post()
  @ApiOperation({ summary: 'Create a class' })
  @ApiCreatedResponse({ type: ClassDto })
  create(@Body() body: CreateClassDto): Promise<ClassDto> {
    return notBuilt();
  }

  @Get(':id')
  @ApiOkResponse({ type: ClassDto })
  @ApiNotFoundResponse()
  get(@Param('id', ParseUUIDPipe) id: string): Promise<ClassDto> {
    return notBuilt();
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Rename a class' })
  @ApiOkResponse({ type: ClassDto })
  @ApiNotFoundResponse()
  update(@Param('id', ParseUUIDPipe) id: string, @Body() body: UpdateClassDto): Promise<ClassDto> {
    return notBuilt();
  }
}
