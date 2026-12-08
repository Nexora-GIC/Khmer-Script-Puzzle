import { Injectable, OnModuleInit } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { config } from '../config/config';

export type PieceKind = 'consonant' | 'subscript' | 'vowel' | 'sign';

/** One entry of content/words.json (format: content/README.md). */
export interface Word {
  id: string;
  text: string;
  level: number;
  slots: { kind: PieceKind; piece: string }[];
  picture: string;
  audio: string;
  active?: boolean;
}

/**
 * words.json, read once at start-up. The engine checks the file (it refuses to start with a bad one);
 * the api only needs each word's text, slots, picture and audio to build what the screen shows.
 * After editing words.json, restart the api as well as the engine.
 */
@Injectable()
export class ContentService implements OnModuleInit {
  private words = new Map<string, Word>();

  onModuleInit() {
    const file = JSON.parse(readFileSync(join(config.contentDir, 'words.json'), 'utf8')) as { words: Word[] };
    this.words = new Map(file.words.map((w) => [w.id, w]));
  }

  /** Inactive words included: old answers still point to them. */
  word(id: string): Word | undefined {
    return this.words.get(id);
  }

  /** Paths on the api; the web adds API_URL in front (contentUrl()). */
  pictureUrl(w: Word): string {
    return `/content/pictures/${w.picture}`;
  }

  audioUrl(w: Word): string {
    return `/content/audio/${w.audio}`;
  }
}
