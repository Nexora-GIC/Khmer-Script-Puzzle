import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

const MODES = ['match', 'tap', 'trace', 'write'] as const;
const KINDS = ['consonant', 'subscript', 'vowel', 'sign'] as const;

/** [x, y, ms]: x, y from 0 to 1 inside the slot's box (0,0 = top left); ms since the first point. */
const STROKES_SCHEMA = {
  type: 'array',
  description: 'Strokes (finger down → up), each a list of [x, y, ms] points',
  items: { type: 'array', items: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 } },
} as const;

export class SlotDto {
  @ApiProperty({ enum: KINDS, enumName: 'PieceKind', description: 'Decides where the box goes on screen' })
  kind!: (typeof KINDS)[number];

  @ApiProperty({ type: String, nullable: true, description: 'The piece shown, or null = blank (the child fills it)' })
  piece!: string | null;
}

export class ChoiceDto {
  @ApiProperty({ description: 'Send this back in the answer. tap: the piece itself. match: a word id.' })
  id!: string;

  @ApiProperty({ type: String, nullable: true, description: 'tap: the piece to show on the button' })
  piece!: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'match: picture, path on the api (the web adds API_URL in front)' })
  picture!: string | null;
}

/** Everything the screen shows for one question. The answers to blank slots are never sent. */
export class QuestionDto {
  @ApiProperty({ enum: MODES, enumName: 'Mode' })
  mode!: (typeof MODES)[number];

  @ApiProperty({ description: 'Path on the api: the web adds API_URL in front', example: '/content/audio/fish.mp3' })
  audio!: string;

  @ApiProperty({ type: String, nullable: true, description: 'The word picture: path on the api (the web adds API_URL in front). null in match (the child picks it).', example: '/content/pictures/fish.png' })
  picture!: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'The whole word. Only in match.' })
  text!: string | null;

  @ApiProperty({ type: [SlotDto], description: 'The word as boxes, in typing order. Empty in match.' })
  slots!: SlotDto[];

  @ApiProperty({ type: [ChoiceDto], description: 'tap: pieces to pick from. match: pictures. trace, write: empty.' })
  choices!: ChoiceDto[];

  @ApiProperty({ type: Number, nullable: true, description: 'Slot to highlight as a hint' })
  hintSlot!: number | null;
}

export class StartSessionDto {
  @ApiProperty({ format: 'uuid' })
  childId!: string;

  @ApiProperty({ description: 'Web app version, saved with the session', example: '0.1.0' })
  appVersion!: string;
}

export class SessionDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: QuestionDto })
  question!: QuestionDto;
}

export class SlotAnswerDto {
  @ApiProperty({ description: 'Index in question.slots' })
  slot!: number;

  @ApiPropertyOptional({ description: 'tap: the id of the picked choice' })
  piece?: string;

  @ApiPropertyOptional(STROKES_SCHEMA)
  strokes?: number[][][];
}

export class AnswerDto {
  @ApiPropertyOptional({ description: 'match: the id of the picked choice' })
  choiceId?: string;

  @ApiPropertyOptional({ type: [SlotAnswerDto], description: 'tap, trace, write: one per blank slot' })
  slots?: SlotAnswerDto[];
}

export class CreateAttemptDto {
  @ApiProperty({ format: 'uuid', description: 'Made by the web (crypto.randomUUID()). Send the same one again on a retry: it is saved only once.' })
  attemptId!: string;

  @ApiProperty({ format: 'uuid' })
  sessionId!: string;

  @ApiProperty({ type: AnswerDto, description: 'Answer to the question the api sent last for this session' })
  answer!: AnswerDto;
}

export class SlotResultDto {
  @ApiProperty()
  slot!: number;

  @ApiProperty()
  correct!: boolean;
}

export class AttemptResultDto {
  @ApiProperty({ description: 'Whole answer right' })
  correct!: boolean;

  @ApiProperty({ type: [SlotResultDto], description: 'Right/wrong per blank slot (the right piece is not sent, so a retry is a real retry)' })
  slots!: SlotResultDto[];

  @ApiProperty({ type: QuestionDto, description: 'What to show next. After a wrong answer: the same question again.' })
  next!: QuestionDto;
}
