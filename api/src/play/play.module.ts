import { Module } from '@nestjs/common';
import { PlayController } from './play.controller';

// sessions + POST /attempts → engine.judge → save attempt/strokes/guesses/versions
@Module({ controllers: [PlayController] })
export class PlayModule {}
