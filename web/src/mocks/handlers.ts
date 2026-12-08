// Every api route from api/openapi.json, answered in the browser. Responses are typed with the
// generated contract: after `npm run gen:api`, a changed DTO makes this file fail to compile.
import { delay, http, HttpResponse } from 'msw';
import type { components } from '../api/generated/api';
import { API_URL } from '../config';
import { db, save, type Session } from './db';
import { judge, newQuestion, placeholderAudio, placeholderPicture } from './game';

type S = components['schemas'];

/** In the browser console: localStorage.setItem('mock:engine-down', '1') → play routes answer 503. */
const engineDown = () => localStorage.getItem('mock:engine-down') === '1';
/** About what one answer takes in real life (browser → api → engine → back). */
const ENGINE_DELAY_MS = 300;

const api = (path: string) => `${API_URL}${path}`;

const REASONS: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  503: 'Service Unavailable',
};
/** Same body shape as NestJS errors. */
const fail = (status: number, message: string) =>
  HttpResponse.json({ statusCode: status, message, error: REASONS[status] }, { status });
const noContent = () => new HttpResponse(null, { status: 204 });

function teacherId(): string | null {
  return db.me?.role === 'teacher' ? db.me.teacher!.id : null;
}
const ownClass = (id: string) => db.classes.find((c) => c.id === id && c.teacherId === teacherId());
const ownChild = (id: string) => {
  const child = db.children.find((c) => c.id === id);
  return child && ownClass(child.classId) ? child : undefined;
};
const classDto = (c: (typeof db.classes)[number]): S['ClassDto'] => ({
  id: c.id,
  name: c.name,
  createdAt: c.createdAt,
  childCount: db.children.filter((k) => k.classId === c.id).length,
});
const meAsTeacher = (t: (typeof db.teachers)[number]): S['MeDto'] => ({
  role: 'teacher',
  teacher: { id: t.id, email: t.email, name: t.name },
  childId: null,
});
const parentCode = () =>
  Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');

const notLoggedIn = () => fail(401, 'Not logged in');

export const handlers = [
  // --- system
  http.get(api('/health'), () =>
    HttpResponse.json({ status: 'ok', engine: engineDown() ? { status: 'down' } : { status: 'ok', engineVersion: 'mock' } }),
  ),
  http.get(api('/version'), () => HttpResponse.json({ appVersion: 'mock' })),

  // --- auth: any email logs in (unknown email → the sample teacher); password "wrong" → 401
  http.post<never, S['RegisterDto']>(api('/auth/register'), async ({ request }) => {
    const body = await request.json();
    if (!body.email || !body.name || (body.password ?? '').length < 8) return fail(400, 'email, name and an 8+ character password are needed');
    if (db.teachers.some((t) => t.email === body.email)) return fail(409, 'Email already used');
    const teacher = { id: crypto.randomUUID(), email: body.email, name: body.name, password: body.password };
    db.teachers.push(teacher);
    db.me = meAsTeacher(teacher);
    save();
    return HttpResponse.json<S['MeDto']>(db.me, { status: 201 });
  }),
  http.post<never, S['LoginDto']>(api('/auth/login'), async ({ request }) => {
    const body = await request.json();
    if (body.password === 'wrong') return fail(401, 'Wrong email or password');
    db.me = meAsTeacher(db.teachers.find((t) => t.email === body.email) ?? db.teachers[0]);
    save();
    return HttpResponse.json<S['MeDto']>(db.me);
  }),
  http.post<never, S['ParentLoginDto']>(api('/auth/parent'), async ({ request }) => {
    const { code } = await request.json();
    const childId = db.parentCodes[(code ?? '').trim().toUpperCase()];
    if (!childId) return fail(401, 'Unknown code');
    db.me = { role: 'parent', teacher: null, childId };
    save();
    return HttpResponse.json<S['MeDto']>(db.me);
  }),
  http.post(api('/auth/logout'), () => {
    db.me = null;
    save();
    return noContent();
  }),
  http.get(api('/auth/me'), () => (db.me ? HttpResponse.json<S['MeDto']>(db.me) : notLoggedIn())),

  // --- classes (teacher only, own classes only)
  http.get(api('/classes'), () => {
    if (!teacherId()) return notLoggedIn();
    return HttpResponse.json<S['ClassDto'][]>(db.classes.filter((c) => c.teacherId === teacherId()).map(classDto));
  }),
  http.post<never, S['CreateClassDto']>(api('/classes'), async ({ request }) => {
    const tid = teacherId();
    if (!tid) return notLoggedIn();
    const { name } = await request.json();
    if (!name?.trim()) return fail(400, 'name is needed');
    const row = { id: crypto.randomUUID(), teacherId: tid, name: name.trim(), createdAt: new Date().toISOString() };
    db.classes.push(row);
    save();
    return HttpResponse.json<S['ClassDto']>(classDto(row), { status: 201 });
  }),
  http.get<{ id: string }>(api('/classes/:id'), ({ params }) => {
    if (!teacherId()) return notLoggedIn();
    const c = ownClass(params.id);
    return c ? HttpResponse.json<S['ClassDto']>(classDto(c)) : fail(404, 'Class not found');
  }),
  http.patch<{ id: string }, S['UpdateClassDto']>(api('/classes/:id'), async ({ params, request }) => {
    if (!teacherId()) return notLoggedIn();
    const c = ownClass(params.id);
    if (!c) return fail(404, 'Class not found');
    const { name } = await request.json();
    if (name?.trim()) c.name = name.trim();
    save();
    return HttpResponse.json<S['ClassDto']>(classDto(c));
  }),

  // --- children
  http.get<{ classId: string }>(api('/classes/:classId/children'), ({ params }) => {
    if (!teacherId()) return notLoggedIn();
    if (!ownClass(params.classId)) return fail(404, 'Class not found');
    return HttpResponse.json<S['ChildDto'][]>(db.children.filter((c) => c.classId === params.classId));
  }),
  http.post<{ classId: string }, S['CreateChildDto']>(api('/classes/:classId/children'), async ({ params, request }) => {
    if (!teacherId()) return notLoggedIn();
    if (!ownClass(params.classId)) return fail(404, 'Class not found');
    const { firstName, avatar } = await request.json();
    if (!firstName?.trim() || !avatar) return fail(400, 'firstName and avatar are needed');
    const child: S['ChildDto'] = {
      id: crypto.randomUUID(),
      classId: params.classId,
      firstName: firstName.trim(),
      avatar,
      consent: false,
      consentAt: null,
      hasParentCode: false,
      createdAt: new Date().toISOString(),
    };
    db.children.push(child);
    save();
    return HttpResponse.json<S['ChildDto']>(child, { status: 201 });
  }),
  http.patch<{ id: string }, S['UpdateChildDto']>(api('/children/:id'), async ({ params, request }) => {
    if (!teacherId()) return notLoggedIn();
    const child = ownChild(params.id);
    if (!child) return fail(404, 'Child not found');
    const body = await request.json();
    if (body.firstName?.trim()) child.firstName = body.firstName.trim();
    if (body.avatar) child.avatar = body.avatar;
    if (body.consent !== undefined && body.consent !== child.consent) {
      child.consent = body.consent;
      child.consentAt = body.consent ? new Date().toISOString() : null;
    }
    save();
    return HttpResponse.json<S['ChildDto']>(child);
  }),
  http.delete<{ id: string }>(api('/children/:id'), ({ params }) => {
    if (!teacherId()) return notLoggedIn();
    if (!ownChild(params.id)) return fail(404, 'Child not found');
    db.children = db.children.filter((c) => c.id !== params.id);
    for (const [code, id] of Object.entries(db.parentCodes)) if (id === params.id) delete db.parentCodes[code];
    save();
    return noContent();
  }),
  http.post<{ id: string }>(api('/children/:id/parent-code'), ({ params }) => {
    if (!teacherId()) return notLoggedIn();
    const child = ownChild(params.id);
    if (!child) return fail(404, 'Child not found');
    for (const [old, id] of Object.entries(db.parentCodes)) if (id === child.id) delete db.parentCodes[old];
    const code = parentCode();
    db.parentCodes[code] = child.id;
    child.hasParentCode = true;
    save();
    return HttpResponse.json<S['ParentCodeDto']>({ code });
  }),

  // --- play (the child plays on the teacher's logged-in device)
  http.post<never, S['StartSessionDto']>(api('/sessions'), async ({ request }) => {
    await delay(ENGINE_DELAY_MS);
    if (!teacherId()) return notLoggedIn();
    const { childId } = await request.json();
    const child = ownChild(childId);
    if (!child) return fail(404, "Child not in the teacher's classes");
    if (!child.consent) return fail(403, 'No parent consent yet');
    if (engineDown()) return fail(503, 'Engine down');
    const session: Session = { id: crypto.randomUUID(), childId, wrong: 0, ended: false, ...newQuestion() };
    db.sessions[session.id] = session;
    save();
    return HttpResponse.json<S['SessionDto']>({ id: session.id, question: session.question }, { status: 201 });
  }),
  http.post<{ id: string }>(api('/sessions/:id/end'), ({ params }) => {
    const session = db.sessions[params.id];
    if (!session || session.ended) return fail(404, 'Session not found');
    session.ended = true;
    save();
    return noContent();
  }),
  http.post<never, S['CreateAttemptDto']>(api('/attempts'), async ({ request }) => {
    await delay(ENGINE_DELAY_MS);
    const body = await request.json();
    const saved = db.attempts[body.attemptId];
    if (saved) return HttpResponse.json<S['AttemptResultDto']>(saved);
    const session = db.sessions[body.sessionId];
    if (!session || session.ended) return fail(404, 'Session not found or already ended');
    if (engineDown()) return fail(503, 'Engine down: answer not checked');

    const result = judge(session, body.answer ?? {});
    if (result.correct) {
      Object.assign(session, { wrong: 0 }, newQuestion(session.wordId));
    } else {
      session.wrong++;
      // After 2 wrong tries on a tap question, highlight the blank slot.
      if (session.question.mode === 'tap' && session.wrong >= 2) session.question = { ...session.question, hintSlot: session.blank };
    }
    const out: S['AttemptResultDto'] = { ...result, next: session.question };
    db.attempts[body.attemptId] = out;
    save();
    return HttpResponse.json<S['AttemptResultDto']>(out);
  }),

  // --- content: placeholder pictures and audio. Only under /api, like the real thing: a screen that
  // forgets contentUrl() (src/api/content.ts) gets a broken image here too.
  http.get<{ file: string }>(api('/content/pictures/:file'), ({ params }) =>
    HttpResponse.text(placeholderPicture(params.file), { headers: { 'Content-Type': 'image/svg+xml' } }),
  ),
  http.get<{ file: string }>(api('/content/audio/:file'), ({ params }) =>
    HttpResponse.arrayBuffer(placeholderAudio(params.file), { headers: { 'Content-Type': 'audio/wav' } }),
  ),
];
