import type { GameMode } from "../features/dashboard/ChildHomeMenuScreen";
import type { HomeTab } from "../components/TabBar";

/** Every URL in the app, in one place, so links can't have typos. */
export const PATHS = {
    welcome: "/",
    start: "/start", // choose: play as guest or log in
    login: "/login",
    home: "/home",
    levels: "/levels",
    progress: "/progress",
    settings: "/settings",
    result: "/result",
    /** e.g. playPath("tap", 3) → "/play/tap?level=3" */
    play: "/play/:mode",
} as const;

export const GAME_MODES: GameMode[] = ["listen", "tap", "trace", "write"];

export function playPath(mode: GameMode, level?: number) {
    return `/play/${mode}` + (level ? `?level=${level}` : "");
}

/** Bottom tab bar → page */
export const TAB_PATH: Record<HomeTab, string> = {
    home: PATHS.home,
    levels: PATHS.levels,
    progress: PATHS.progress,
};
