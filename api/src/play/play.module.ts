import { Module } from '@nestjs/common';
import { PlayController } from './play.controller';
import { PlayService } from './play.service';

// sessions + POST /attempts → engine.judge → save attempt, child state and next question
@Module({ controllers: [PlayController], providers: [PlayService] })
export class PlayModule {}
