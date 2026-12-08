import { InternalServerErrorException } from '@nestjs/common';
import type { ContentService } from '../content/content.service';
import type { EngineAnswer, Question } from '../engine/engine.service';
import type { AnswerDto, QuestionDto } from './play.dto';

/** Engine question (word id, blank slots, choices) → what the screen shows (play.dto.ts). */
export function toQuestionDto(content: ContentService, q: Question): QuestionDto {
  const word = content.word(q.wordId);
  if (!word) throw new InternalServerErrorException(`word "${q.wordId}" is not in words.json: restart the api after editing it`);

  if (q.mode === 'match') {
    return {
      mode: q.mode,
      audio: content.audioUrl(word),
      picture: null,
      text: word.text,
      slots: [],
      choices: q.choices.map((id) => {
        const w = content.word(id);
        if (!w) throw new InternalServerErrorException(`word "${id}" is not in words.json`);
        return { id, piece: null, picture: content.pictureUrl(w) };
      }),
      hintSlot: null,
    };
  }
  return {
    mode: q.mode,
    audio: content.audioUrl(word),
    picture: content.pictureUrl(word),
    text: null,
    slots: word.slots.map((s, i) => ({ kind: s.kind, piece: q.blankSlots.includes(i) ? null : s.piece })),
    choices: q.mode === 'tap' ? q.choices.map((p) => ({ id: p, piece: p, picture: null })) : [],
    hintSlot: null, // hints come with the adaptive work (Sprint 3)
  };
}

/** Web answer → engine answer. */
export function toEngineAnswer(a: AnswerDto | undefined): EngineAnswer {
  const out: EngineAnswer = {};
  if (a?.choiceId) out.pickedWordId = a.choiceId;
  if (a?.slots?.length) out.slots = a.slots.map((s) => ({ slot: s.slot, piece: s.piece, strokes: s.strokes }));
  return out;
}
