import { Module } from '@nestjs/common';
import { ClassesController } from './classes.controller';

// teacher's classes
@Module({ controllers: [ClassesController] })
export class ClassesModule {}
