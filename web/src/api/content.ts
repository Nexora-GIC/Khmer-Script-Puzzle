import { API_URL } from '../config';

/** Picture and audio paths in api answers (e.g. question.picture) are paths on the api: show them through this. */
export const contentUrl = (path: string) => `${API_URL}${path}`;
