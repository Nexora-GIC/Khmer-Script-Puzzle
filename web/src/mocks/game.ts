// Mock questions and judging from the real api/content/words.json. Match and Tap only, random order:
// the real choice of word, mode, blank slot and decoys is the engine's (docs/game-flow.md).
import content from '../../../api/content/words.json';
import type { components } from '../api/generated/api';
import type { Question, Session } from './db';

type S = components['schemas'];
type Kind = S['PieceKind'];

interface Word {
  id: string;
  text: string;
  level: number;
  slots: { kind: Kind; piece: string }[];
  picture: string;
  audio: string;
  active?: boolean;
}

export const words = (content.words as Word[]).filter((w) => w.active !== false);

// Same decoy alphabet as engine/internal/content/alphabet.go.
const consonants = Array.from({ length: 0x17a2 - 0x1780 + 1 }, (_, i) => 0x1780 + i)
  .filter((c) => c !== 0x179d && c !== 0x179e)
  .map((c) => String.fromCodePoint(c));
const alphabet: Record<Kind, string[]> = {
  consonant: consonants,
  subscript: consonants.filter((c) => c !== 'ឡ').map((c) => '្' + c),
  vowel: ['ា', 'ិ', 'ី', 'ឹ', 'ឺ', 'ុ', 'ូ', 'ួ', 'ើ', 'ឿ', 'ៀ', 'េ', 'ែ', 'ៃ', 'ោ', 'ៅ', 'ុំ', 'ាំ', 'ាះ', 'ិះ', 'ុះ', 'េះ', 'ោះ'],
  sign: ['ំ', 'ះ', 'ៈ', '់', '៉', '៊', '៍', '័'],
};

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
const shuffle = <T>(list: T[]): T[] => [...list].sort(() => Math.random() - 0.5);

// Paths on the api, as the contract says; the web shows them through contentUrl().
const pictureUrl = (w: Word) => `/content/pictures/${w.picture}`;
const audioUrl = (w: Word) => `/content/audio/${w.audio}`;

/** A new question, never the same word twice in a row. */
export function newQuestion(lastWordId?: string): Pick<Session, 'wordId' | 'blank' | 'question'> {
  const word = pick(words.length > 1 ? words.filter((w) => w.id !== lastWordId) : words);

  if (Math.random() < 0.5) {
    const others = shuffle(words.filter((w) => w.id !== word.id)).slice(0, 3);
    const question: Question = {
      mode: 'match',
      audio: audioUrl(word),
      picture: null,
      text: word.text,
      slots: [],
      choices: shuffle([word, ...others]).map((w) => ({ id: w.id, piece: null, picture: pictureUrl(w) })),
      hintSlot: null,
    };
    return { wordId: word.id, blank: null, question };
  }

  const blank = Math.floor(Math.random() * word.slots.length);
  const right = word.slots[blank];
  const decoys = shuffle(alphabet[right.kind].filter((p) => p !== right.piece)).slice(0, 1 + Math.floor(Math.random() * 3));
  const question: Question = {
    mode: 'tap',
    audio: audioUrl(word),
    picture: pictureUrl(word),
    text: null,
    slots: word.slots.map((s, i) => ({ kind: s.kind, piece: i === blank ? null : s.piece })),
    choices: shuffle([right.piece, ...decoys]).map((p) => ({ id: p, piece: p, picture: null })),
    hintSlot: null,
  };
  return { wordId: word.id, blank, question };
}

/** Right/wrong for the session's current question. */
export function judge(session: Session, answer: S['AnswerDto']): Pick<S['AttemptResultDto'], 'correct' | 'slots'> {
  if (session.question.mode === 'match') {
    return { correct: answer.choiceId === session.wordId, slots: [] };
  }
  const blank = session.blank!;
  const word = words.find((w) => w.id === session.wordId)!;
  const given = answer.slots?.find((s) => s.slot === blank)?.piece;
  const correct = given === word.slots[blank].piece;
  return { correct, slots: [{ slot: blank, correct }] };
}

/** Placeholder picture until the real ones exist: the word on a coloured square. */
export function placeholderPicture(file: string): string {
  const word = words.find((w) => w.picture === file);
  const hue = [...file].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
<rect width="300" height="300" rx="24" fill="hsl(${hue} 70% 85%)"/>
<text x="150" y="150" font-size="72" text-anchor="middle" font-family="sans-serif">${word?.text ?? '?'}</text>
<text x="150" y="230" font-size="28" text-anchor="middle" font-family="sans-serif" fill="#555">${word?.id ?? file}</text>
</svg>`;
}

/** Placeholder audio until the real recordings exist: a short beep, a different pitch per file. */
export function placeholderAudio(file: string): ArrayBuffer {
  const rate = 8000;
  const samples = rate / 2;
  const freq = 300 + ([...file].reduce((h, c) => h + c.charCodeAt(0), 0) % 500);
  const buf = new ArrayBuffer(44 + samples);
  const v = new DataView(buf);
  const str = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + samples, true);
  str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, rate, true);
  v.setUint32(28, rate, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true); // 8-bit
  str(36, 'data');
  v.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) {
    const fade = Math.min(1, (samples - i) / 400);
    v.setUint8(44 + i, 128 + Math.round(60 * fade * Math.sin((2 * Math.PI * freq * i) / rate)));
  }
  return buf;
}
