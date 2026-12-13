import { useState } from "react";
import {
    Navigate,
    useLocation,
    useNavigate,
    useParams,
    useSearchParams,
} from "react-router";
import { usePlayer } from "../app/PlayerContext";
import { WelcomeScreen } from "../features/auth/WelcomeScreen";
import { ChooseHowToPlayScreen } from "../features/auth/ChooseHowToPlayScreen";
import { LoginScreen } from "../features/auth/LoginScreen";
import {
    ChildHomeMenuScreen,
    type GameMode,
} from "../features/dashboard/ChildHomeMenuScreen";
import { LevelSelectionScreen } from "../features/dashboard/LevelSelectionScreen";
import {
    ChildProgressScreen,
    DEFAULT_BADGES,
} from "../features/dashboard/ChildProgressScreen";
import { SettingScreen } from "../features/dashboard/SettingScreen";
import { MatchScreen } from "../features/game/MatchScreen";
import { TapScreen } from "../features/game/TapScreen";
import { TraceScreen } from "../features/game/TraceScreen";
import { WriteScreen } from "../features/game/WriteScreen";
import { GameResultScreen } from "../features/game/GameResultScreen";
import type { AnswerStatus } from "../features/game/PictureChoiceScreen";
import type { HomeTab } from "../components/TabBar";
import {
    SAMPLE_CORRECT_ID,
    SAMPLE_CURRENT_LEVEL,
    SAMPLE_LEVELS,
    SAMPLE_OPTIONS,
    SAMPLE_PROGRESS,
    SAMPLE_STARS,
    SAMPLE_TAP,
} from "../mocks/sampleData";
import { GAME_MODES, PATHS, TAB_PATH, playPath } from "./paths";

/*
 * One small component per page. Each takes the data the screen needs
 * (sample data for now, API data later) and turns button presses into
 * navigation. The screens themselves don't know about URLs.
 */

function useTabs() {
    const navigate = useNavigate();
    return (tab: HomeTab) => navigate(TAB_PATH[tab]);
}

// ───────── start / login ─────────

export function WelcomePage() {
    const navigate = useNavigate();
    return <WelcomeScreen onPlay={() => navigate(PATHS.start)} />;
}

export function StartPage() {
    const navigate = useNavigate();
    const { setName } = usePlayer();
    return (
        <ChooseHowToPlayScreen
            onBack={() => navigate(PATHS.welcome)}
            onPlayAsGuest={() => {
                setName(undefined);
                navigate(PATHS.home);
            }}
            onLogin={() => navigate(PATHS.login)}
        />
    );
}

export function LoginPage() {
    const navigate = useNavigate();
    const { setName } = usePlayer();
    return (
        <LoginScreen
            onBack={() => navigate(-1)}
            onSubmit={(username) => {
                // TODO: call the API; for now any name + password logs in
                setName(username);
                // replace: the back button shouldn't return to the login form
                navigate(PATHS.home, { replace: true });
            }}
        />
    );
}

// ───────── home, levels, progress, settings ─────────

export function HomePage() {
    const navigate = useNavigate();
    const changeTab = useTabs();
    const { name } = usePlayer();
    return (
        <ChildHomeMenuScreen
            playerName={name}
            stars={SAMPLE_STARS}
            level={SAMPLE_CURRENT_LEVEL}
            nextLesson="ព្យញ្ជនៈ: គ ឃ ង"
            lessonProgress={0.5}
            onContinue={() => navigate(PATHS.levels)}
            onSelectMode={(mode) =>
                navigate(playPath(mode, SAMPLE_CURRENT_LEVEL))
            }
            onOpenSettings={() => navigate(PATHS.settings)}
            onChangeTab={changeTab}
        />
    );
}

export function LevelsPage() {
    const navigate = useNavigate();
    const changeTab = useTabs();
    return (
        <LevelSelectionScreen
            levels={SAMPLE_LEVELS}
            totalStars={SAMPLE_STARS}
            onBack={() => navigate(PATHS.home)}
            onSelectLevel={(id) => navigate(playPath("listen", id))}
            onChangeTab={changeTab}
        />
    );
}

export function ProgressPage() {
    const navigate = useNavigate();
    const changeTab = useTabs();
    const { name } = usePlayer();
    return (
        <ChildProgressScreen
            playerName={name ?? "ភ្ញៀវ"}
            levelsDone={SAMPLE_PROGRESS.levelsDone}
            levelsTotal={SAMPLE_PROGRESS.levelsTotal}
            stars={SAMPLE_STARS}
            modes={SAMPLE_PROGRESS.modes}
            badges={DEFAULT_BADGES}
            onOpenSettings={() => navigate(PATHS.settings)}
            onChangeTab={changeTab}
        />
    );
}

export function SettingsPage() {
    const navigate = useNavigate();
    const { name, setName, sound, setSound } = usePlayer();
    return (
        <SettingScreen
            settings={sound}
            onChangeSettings={setSound}
            accountType={name ? "student" : "guest"}
            studentName={name}
            onBack={() => navigate(-1)}
            onLogin={() => navigate(PATHS.login)}
            onLogout={() => {
                setName(undefined);
                navigate(PATHS.welcome, { replace: true });
            }}
        />
    );
}

// ───────── games: /play/:mode?level=n ─────────

interface GameProps {
    level: number;
    progress: number;
    stars: number;
    onBack: () => void;
    onPlaySound: () => void;
    /** go to the result page; it remembers which game to replay */
    finish: () => void;
}

export function PlayPage() {
    const navigate = useNavigate();
    const { mode } = useParams();
    const [search] = useSearchParams();

    // unknown game in the URL → back to home
    if (!GAME_MODES.includes(mode as GameMode)) {
        return <Navigate to={PATHS.home} replace />;
    }
    const gameMode = mode as GameMode;
    const level = Number(search.get("level")) || SAMPLE_CURRENT_LEVEL;

    const common: GameProps = {
        level,
        progress: 0.4,
        stars: SAMPLE_STARS,
        onBack: () => navigate(PATHS.home),
        onPlaySound: () => {
            /* TODO: play the word's audio */
        },
        finish: () =>
            navigate(PATHS.result, { state: { mode: gameMode, level } }),
    };

    // a different component per game, so switching game starts fresh
    switch (gameMode) {
        case "listen":
            return <ListenGame {...common} />;
        case "tap":
            return <TapGame {...common} />;
        case "trace":
            return <TraceGame {...common} />;
        case "write":
            return <WriteGame {...common} />;
    }
}

function ListenGame({ finish, ...common }: GameProps) {
    const [picked, setPicked] = useState<string>();
    const [status, setStatus] = useState<AnswerStatus>("idle");
    return (
        <MatchScreen
            {...common}
            options={SAMPLE_OPTIONS}
            selectedId={picked}
            status={status}
            onSelect={(id) => {
                setPicked(id);
                setStatus(id === SAMPLE_CORRECT_ID ? "correct" : "wrong");
            }}
            onNext={finish}
        />
    );
}

function TapGame({ finish, ...common }: GameProps) {
    return <TapScreen {...common} {...SAMPLE_TAP} onNext={finish} />;
}

function TraceGame({ finish, ...common }: GameProps) {
    return (
        <TraceScreen {...common} step={1} totalSteps={3} onCheck={finish} />
    );
}

function WriteGame({ finish, ...common }: GameProps) {
    return <WriteScreen {...common} onCheck={finish} />;
}

// ───────── result ─────────

export function ResultPage() {
    const navigate = useNavigate();
    // which game / level just finished (sent by the game page)
    const state = useLocation().state as
        | { mode?: GameMode; level?: number }
        | null;
    const mode = state?.mode ?? "listen";
    const level = state?.level ?? SAMPLE_CURRENT_LEVEL;

    return (
        <GameResultScreen
            levelLabel={`កម្រិតទី ${level} • អក្សរ ក`}
            starsEarned={2}
            correct={8}
            total={10}
            starsGained={2}
            score={80}
            onHome={() => navigate(PATHS.home)}
            onNextLevel={() => navigate(PATHS.levels)}
            onReplay={() => navigate(playPath(mode, level), { replace: true })}
        />
    );
}
