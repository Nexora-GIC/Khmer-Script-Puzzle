import { createHmac, randomBytes, randomInt } from 'node:crypto';
import { config } from '../config/config';

/** Login cookie value: 32 random bytes. */
export const newToken = (): string => randomBytes(32).toString('base64url');

/** What the database stores for a login token or parent code (keyed with SESSION_SECRET). */
export const secretHash = (value: string): string =>
  createHmac('sha256', config.sessionSecret).update(value).digest('base64url');

// No 0/O, 1/I/L: easy to read out and type.
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const PARENT_CODE_LENGTH = 6;

export function newParentCode(): string {
  let code = '';
  for (let i = 0; i < PARENT_CODE_LENGTH; i++) code += CODE_LETTERS[randomInt(CODE_LETTERS.length)];
  return code;
}

/** "k7p-4qx " → "K7P4QX" */
export const normalizeParentCode = (code: string): string => code.toUpperCase().replace(/[\s-]/g, '');
