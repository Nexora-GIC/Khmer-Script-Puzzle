import { Module } from '@nestjs/common';
import { ChildrenController } from './children.controller';
import { ChildrenService } from './children.service';

// children in a class, consent flag, parent codes
@Module({ controllers: [ChildrenController], providers: [ChildrenService] })
export class ChildrenModule {}
