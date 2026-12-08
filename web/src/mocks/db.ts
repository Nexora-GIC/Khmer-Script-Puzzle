// Mock data, kept in sessionStorage so a page reload keeps you logged in. Close the tab (or
// sessionStorage.clear()) to start again from the sample data.
import type { components } from '../api/generated/api';

type S = components['schemas'];
export type Question = S['QuestionDto'];

export type Teacher = S['TeacherDto'] & { password: string };
export type ClassRow = Omit<S['ClassDto'], 'childCount'> & { teacherId: string };
export interface Session {
  id: string;
  childId: string;
  wordId: string;
  /** tap: index of the blank slot */
  blank: number | null;
  question: Question;
  wrong: number;
  ended: boolean;
}
interface Db {
  teachers: Teacher[];
  me: S['MeDto'] | null;
  classes: ClassRow[];
  children: S['ChildDto'][];
  /** code → childId */
  parentCodes: Record<string, string>;
  sessions: Record<string, Session>;
  /** attemptId → result, so a retry with the same attemptId gets the same answer */
  attempts: Record<string, S['AttemptResultDto']>;
}

const KEY = 'mock-db';

function seed(): Db {
  const now = new Date().toISOString();
  const teacher: Teacher = { id: crypto.randomUUID(), email: 'teacher@school.edu.kh', name: 'Sok Dara', password: 'password' };
  const cls: ClassRow = { id: crypto.randomUUID(), teacherId: teacher.id, name: 'Grade 1A', createdAt: now };
  const child = (firstName: string, avatar: string, consent: boolean): S['ChildDto'] => ({
    id: crypto.randomUUID(),
    classId: cls.id,
    firstName,
    avatar,
    consent,
    consentAt: consent ? now : null,
    hasParentCode: false,
    createdAt: now,
  });
  const children = [child('Dara', 'elephant', true), child('Sophea', 'rabbit', true), child('Vibol', 'tiger', true), child('Chenda', 'bird', false)];
  children[0].hasParentCode = true;
  return {
    teachers: [teacher],
    me: null,
    classes: [cls],
    children,
    parentCodes: { K7P4QX: children[0].id },
    sessions: {},
    attempts: {},
  };
}

function load(): Db {
  const saved = sessionStorage.getItem(KEY);
  return saved ? (JSON.parse(saved) as Db) : seed();
}

export const db = load();

export function save() {
  sessionStorage.setItem(KEY, JSON.stringify(db));
}
