import { Module } from '@nestjs/common';
import { ChildrenController } from './children.controller';

// children in a class, consent flag, parent codes
@Module({ controllers: [ChildrenController] })
export class ChildrenModule {}
