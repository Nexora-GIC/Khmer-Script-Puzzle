import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { notBuilt } from '../common/not-built';
import { ChildDto, CreateChildDto, ParentCodeDto, UpdateChildDto } from './children.dto';

/** Teacher only, and only children in their own classes (anyone else's → 404). */
@ApiTags('children')
@ApiCookieAuth('session')
@Controller()
export class ChildrenController {
  @Get('classes/:classId/children')
  @ApiOperation({ summary: 'Children in a class (the avatar page)' })
  @ApiOkResponse({ type: [ChildDto] })
  @ApiNotFoundResponse()
  list(@Param('classId', ParseUUIDPipe) classId: string): Promise<ChildDto[]> {
    return notBuilt();
  }

  @Post('classes/:classId/children')
  @ApiOperation({ summary: 'Add a child (consent starts false)' })
  @ApiCreatedResponse({ type: ChildDto })
  @ApiNotFoundResponse()
  create(@Param('classId', ParseUUIDPipe) classId: string, @Body() body: CreateChildDto): Promise<ChildDto> {
    return notBuilt();
  }

  @Patch('children/:id')
  @ApiOperation({ summary: 'Change name, avatar or consent' })
  @ApiOkResponse({ type: ChildDto })
  @ApiNotFoundResponse()
  update(@Param('id', ParseUUIDPipe) id: string, @Body() body: UpdateChildDto): Promise<ChildDto> {
    return notBuilt();
  }

  @Delete('children/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a child and all their data (sessions, answers, samples)' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return notBuilt();
  }

  @Post('children/:id/parent-code')
  @HttpCode(200)
  @ApiOperation({ summary: 'Make a new parent code (the old one stops working)' })
  @ApiOkResponse({ type: ParentCodeDto })
  @ApiNotFoundResponse()
  parentCode(@Param('id', ParseUUIDPipe) id: string): Promise<ParentCodeDto> {
    return notBuilt();
  }
}
