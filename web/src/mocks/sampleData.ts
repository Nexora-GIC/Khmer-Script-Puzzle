import type { LevelInfo } from "../features/dashboard/LevelSelectionScreen";
import type { ChoiceOption } from "../features/game/PictureChoiceScreen";

// Sample data so every page has something to show.
// Replace each of these with data from the API when the backend is ready.

/** 12 levels to show that the map scrolls; the backend can send any number. */
export const SAMPLE_LEVELS: LevelInfo[] = Array.from({ length: 12 }, (_, i) => {
    const id = i + 1;
    if (id < 5) return { id, status: "done", stars: id % 3 === 0 ? 2 : 3 };
    if (id === 5) return { id, status: "current" };
    return { id, status: "locked" };
});

export const SAMPLE_STARS = 12;
export const SAMPLE_CURRENT_LEVEL = 5;

export const SAMPLE_OPTIONS: ChoiceOption[] = [
    { id: "chicken", label: "មាន់", image: "/images/pic-chicken.jpg" },
    { id: "cat", label: "ឆ្មា", image: "/images/pic-cat.jpg" },
    { id: "fish", label: "ត្រី", image: "/images/pic-fish.jpg" },
    { id: "empty", label: "ទទេ" },
];
export const SAMPLE_CORRECT_ID = "chicken";

export const SAMPLE_TAP = {
    image: "/images/pic-fish.jpg",
    imageLabel: "ត្រី",
    answer: "ត្រី",
    tiles: ["ត", "្រ", "ី", "ក", "ា", "ម"],
};

export const SAMPLE_PROGRESS = {
    levelsDone: 4,
    levelsTotal: SAMPLE_LEVELS.length,
    modes: [
        { mode: "listen" as const, done: 8, total: 10 },
        { mode: "tap" as const, done: 5, total: 10 },
        { mode: "trace" as const, done: 7, total: 10 },
        { mode: "write" as const, done: 3, total: 10 },
    ],
};
