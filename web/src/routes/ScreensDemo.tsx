import { useState } from "react";
import { WelcomeScreen } from "../features/auth/WelcomeScreen";
import { ChooseHowToPlayScreen } from "../features/auth/ChooseHowToPlayScreen";
import { LoginScreen } from "../features/auth/LoginScreen";
import {
    ChildHomeMenuScreen,
    type GameMode,
    type HomeTab,
} from "../features/dashboard/ChildHomeMenuScreen";
import {
    LevelSelectionScreen,
    type LevelInfo,
} from "../features/dashboard/LevelSelectionScreen";
import {
    ChildProgressScreen,
    DEFAULT_BADGES,
} from "../features/dashboard/ChildProgressScreen";
import {
    SettingScreen,
    type SoundSettings,
} from "../features/dashboard/SettingScreen";
import { MatchScreen } from "../features/game/MatchScreen";
import { TapScreen } from "../features/game/TapScreen";
import { TraceScreen } from "../features/game/TraceScreen";
import { WriteScreen } from "../features/game/WriteScreen";
import { GameResultScreen } from "../features/game/GameResultScreen";
import type {
    AnswerStatus,
    ChoiceOption,
} from "../features/game/PictureChoiceScreen";

const STEPS = [
    "welcome",
    "choose",
    "login",
    "home",
    "levels",
    "progress",
    "settings",
    "listen",
    "tap",
    "trace",
    "write",
    "result",
] as const;
type Step = (typeof STEPS)[number];

/** Open one screen directly, e.g. http://localhost:5180/?screen=levels */
function initialStep(): Step {
    const s = new URLSearchParams(window.location.search).get("screen");
    return STEPS.includes(s as Step) ? (s as Step) : "welcome";
}

// ───── sample data (replace with data from the API later) ─────
// 12 levels to show that the map scrolls; the backend can send any number
const SAMPLE_LEVELS: LevelInfo[] = Array.from({ length: 12 }, (_, i) => {
    const id = i + 1;
    if (id < 5) return { id, status: "done", stars: id % 3 === 0 ? 2 : 3 };
    if (id === 5) return { id, status: "current" };
    return { id, status: "locked" };
});

const SAMPLE_OPTIONS: ChoiceOption[] = [
    { id: "chicken", label: "មាន់", image: "/images/pic-chicken.jpg" },
    { id: "cat", label: "ឆ្មា", image: "/images/pic-cat.jpg" },
    { id: "fish", label: "ត្រី", image: "/images/pic-fish.jpg" },
    { id: "empty", label: "ទទេ" },
];
const CORRECT_ID = "chicken";

/**
 * Temporary wiring so all screens can be clicked through.
 * Replace with real routes (and real login / API data) later.
 */
export function ScreensDemo() {
    const [step, setStep] = useState<Step>(initialStep);
    const [name, setName] = useState<string | undefined>(undefined);
    const [sound, setSound] = useState<SoundSettings>({
        music: true,
        sound: true,
        voice: false,
    });
    const [picked, setPicked] = useState<string | undefined>();
    const [status, setStatus] = useState<AnswerStatus>("idle");

    const goTab = (tab: HomeTab) => setStep(tab);
    const openMode = (mode: GameMode) => {
        setPicked(undefined);
        setStatus("idle");
        setStep(mode);
    };
    const pick = (id: string) => {
        setPicked(id);
        setStatus(id === CORRECT_ID ? "correct" : "wrong");
    };
    const gameCommon = {
        level: 3,
        progress: 0.4,
        stars: 12,
        onBack: () => setStep("home"),
        onPlaySound: () => {},
    };

    switch (step) {
        case "welcome":
            return <WelcomeScreen onPlay={() => setStep("choose")} />;

        case "choose":
            return (
                <ChooseHowToPlayScreen
                    onBack={() => setStep("welcome")}
                    onPlayAsGuest={() => {
                        setName(undefined);
                        setStep("home");
                    }}
                    onLogin={() => setStep("login")}
                />
            );

        case "login":
            return (
                <LoginScreen
                    onBack={() => setStep("choose")}
                    onSubmit={(username) => {
                        setName(username);
                        setStep("home");
                    }}
                />
            );

        case "home":
            return (
                <ChildHomeMenuScreen
                    playerName={name}
                    stars={12}
                    level={3}
                    nextLesson="ព្យញ្ជនៈ: គ ឃ ង"
                    lessonProgress={0.5}
                    onContinue={() => setStep("levels")}
                    onSelectMode={openMode}
                    onOpenSettings={() => setStep("settings")}
                    onChangeTab={goTab}
                />
            );

        case "levels":
            return (
                <LevelSelectionScreen
                    levels={SAMPLE_LEVELS}
                    totalStars={12}
                    onBack={() => setStep("home")}
                    onSelectLevel={() => openMode("listen")}
                    onChangeTab={goTab}
                />
            );

        case "progress":
            return (
                <ChildProgressScreen
                    playerName={name ?? "ភ្ញៀវ"}
                    levelsDone={2}
                    levelsTotal={6}
                    stars={12}
                    modes={[
                        { mode: "listen", done: 8, total: 10 },
                        { mode: "tap", done: 5, total: 10 },
                        { mode: "trace", done: 7, total: 10 },
                        { mode: "write", done: 3, total: 10 },
                    ]}
                    badges={DEFAULT_BADGES}
                    onOpenSettings={() => setStep("settings")}
                    onChangeTab={goTab}
                />
            );

        case "settings":
            return (
                <SettingScreen
                    settings={sound}
                    onChangeSettings={setSound}
                    accountType={name ? "student" : "guest"}
                    studentName={name}
                    onBack={() => setStep("home")}
                    onLogin={() => setStep("login")}
                    onLogout={() => {
                        setName(undefined);
                        setStep("welcome");
                    }}
                />
            );

        case "listen":
            return (
                <MatchScreen
                    {...gameCommon}
                    options={SAMPLE_OPTIONS}
                    selectedId={picked}
                    status={status}
                    onSelect={pick}
                    onNext={() => setStep("result")}
                />
            );

        case "tap":
            return (
                <TapScreen
                    {...gameCommon}
                    image="/images/pic-fish.jpg"
                    imageLabel="ត្រី"
                    answer="ត្រី"
                    tiles={["ត", "្រ", "ី", "ក", "ា", "ម"]}
                    onNext={() => setStep("result")}
                />
            );

        case "trace":
            return (
                <TraceScreen
                    {...gameCommon}
                    step={1}
                    totalSteps={3}
                    onCheck={() => setStep("result")}
                />
            );

        case "write":
            return (
                <WriteScreen
                    {...gameCommon}
                    onCheck={() => setStep("result")}
                />
            );

        case "result":
            return (
                <GameResultScreen
                    levelLabel="កម្រិតទី ៣ • អក្សរ ក"
                    starsEarned={2}
                    correct={8}
                    total={10}
                    starsGained={2}
                    score={80}
                    onHome={() => setStep("home")}
                    onNextLevel={() => setStep("levels")}
                    onReplay={() => openMode("listen")}
                />
            );
    }
}
