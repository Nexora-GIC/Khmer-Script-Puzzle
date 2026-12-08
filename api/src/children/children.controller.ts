import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, UsePipes } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { TeacherId } from '../auth/auth.decorators';
import { validate } from '../common/validation';
import { ChildDto, CreateChildDto, ParentCodeDto, UpdateChildDto } from './children.dto';
import { ChildrenService } from './children.service';

/** Teacher only, and only children in their own classes (anyone else's → 404). */
@ApiTags('children')
@ApiCookieAuth('session')
@ApiUnauthorizedResponse({ description: 'Not logged in' })
@ApiForbiddenResponse({ description: 'Logged in as a parent' })
@Controller()
@UsePipes(validate)
export class ChildrenController {
  constructor(private readonly children: ChildrenService) {}

  @Get('classes/:classId/children')
  @ApiOperation({ summary: 'Children in a class (the avatar page)' })
  @ApiOkResponse({ type: [ChildDto] })
  @ApiNotFoundResponse()
  list(@TeacherId() teacherId: string, @Param('classId', ParseUUIDPipe) classId: string): Promise<ChildDto[]> {
    return this.children.list(teacherId, classId);
  }

  @Post('classes/:classId/children')
  @ApiOperation({ summary: 'Add a child (consent starts false)' })
  @ApiCreatedResponse({ type: ChildDto })
  @ApiNotFoundResponse()
  create(
    @TeacherId() teacherId: string,
    @Param('classId', ParseUUIDPipe) classId: string,
    @Body() body: CreateChildDto,
  ): Promise<ChildDto> {
    return this.children.create(teacherId, classId, body);
  }

  @Patch('children/:id')
  @ApiOperation({ summary: 'Change name, avatar or consent' })
  @ApiOkResponse({ type: ChildDto })
  @ApiNotFoundResponse()
  update(
    @TeacherId() teacherId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateChildDto,
  ): Promise<ChildDto> {
    return this.children.update(teacherId, id, body);
  }

  @Delete('children/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a child and all their data (sessions, answers, samples)' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@TeacherId() teacherId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.children.remove(teacherId, id);
  }

  @Post('children/:id/parent-code')
  @HttpCode(200)
  @ApiOperation({ summary: 'Make a new parent code (the old one stops working and its parent is logged out)' })
  @ApiOkResponse({ type: ParentCodeDto })
  @ApiNotFoundResponse()
  parentCode(@TeacherId() teacherId: string, @Param('id', ParseUUIDPipe) id: string): Promise<ParentCodeDto> {
    return this.children.newParentCode(teacherId, id);
  }
}
