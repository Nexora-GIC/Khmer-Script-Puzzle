import { Cloud, Hills } from "../../components/Scenery";
import { Icon } from "../../components/Icon";
import { TabBar, type HomeTab } from "../../components/TabBar";
import "../../components/ui.css";
import "../../components/game.css";
import { toKhmerDigits } from "./khmerDigits";
import type { GameMode } from "./ChildHomeMenuScreen";

export interface ModeProgress {
    mode: GameMode;
    /** correct answers so far */
    done: number;
    total: number;
}

export interface Badge {
    id: string;
    label: string;
    tone: "yellow" | "mint" | "orange";
    icon: "star" | "check" | "sound";
    earned: boolean;
}

interface ChildProgressScreenProps {
    playerName: string;
    levelsDone: number;
    levelsTotal: number;
    stars: number;
    modes: ModeProgress[];
    badges: Badge[];
    encouragement?: string;
    onOpenSettings: () => void;
    onChangeTab?: (tab: HomeTab) => void;
}

const MODE_INFO: Record<
    GameMode,
    { label: string; thumb: string; fill: "green" | "yellow" | "orange" }
> = {
    listen: {
        label: "ស្តាប់ និងជ្រើសរើស",
        thumb: "/images/thumb-listen.png",
        fill: "green",
    },
    tap: {
        label: "ផ្គុំអក្សរ",
        thumb: "/images/thumb-tap.png",
        fill: "yellow",
    },
    trace: {
        label: "គូសតាមអក្សរ",
        thumb: "/images/thumb-trace.png",
        fill: "green",
    },
    write: {
        label: "សរសេរអក្សរ",
        thumb: "/images/thumb-write.png",
        fill: "orange",
    },
};

export const DEFAULT_BADGES: Badge[] = [
    {
        id: "gold",
        label: "ផ្កាយមាស",
        tone: "yellow",
        icon: "star",
        earned: true,
    },
    {
        id: "neat",
        label: "សរសេរស្អាត",
        tone: "mint",
        icon: "check",
        earned: true,
    },
    {
        id: "listen",
        label: "ពូកែស្តាប់",
        tone: "orange",
        icon: "sound",
        earned: true,
    },
];

/** The child's progress: stars, per-game results and badges. */
export function ChildProgressScreen({
    playerName,
    levelsDone,
    levelsTotal,
    stars,
    modes,
    badges,
    encouragement = "អស្ចារ្យណាស់! បន្តហាត់រៀនរាល់ថ្ងៃណា!",
    onOpenSettings,
    onChangeTab,
}: ChildProgressScreenProps) {
    return (
        <main className="screen scene">
            <Hills />
            <div className="scene__wrap">
                <Cloud className="cloud--right" />
                <header className="progress__head">
                    <h1 className="progress__title">វឌ្ឍនភាព</h1>
                    <button
                        type="button"
                        className="icon-btn"
                        onClick={onOpenSettings}
                        aria-label="ការកំណត់"
                    >
                        <Icon name="settings" size={22} />
                    </button>
                </header>

                <section className="card card--thick profile">
                    <img
                        className="profile__avatar"
                        src="/images/mascot-bear.png"
                        alt=""
                    />
                    <div className="profile__text">
                        <p className="profile__name">{playerName}</p>
                        <p className="profile__sub">
                            {toKhmerDigits(levelsDone)}/
                            {toKhmerDigits(levelsTotal)} កម្រិតបានបញ្ចប់
                        </p>
                    </div>
                    <span
                        className="profile__stars"
                        aria-label={`ផ្កាយ ${stars}`}
                    >
                        <Icon name="star" size={22} />
                        {toKhmerDigits(stars)}
                    </span>
                </section>

                {modes.map((m) => {
                    const info = MODE_INFO[m.mode];
                    const percent = Math.round(
                        Math.min(1, m.done / Math.max(1, m.total)) * 100,
                    );
                    return (
                        <section key={m.mode} className="card pmode">
                            <img
                                className="pmode__thumb"
                                src={info.thumb}
                                alt=""
                            />
                            <div className="pmode__body">
                                <div className="pmode__row">
                                    <h2 className="pmode__name">{info.label}</h2>
                                    <span className="pmode__count">
                                        {toKhmerDigits(m.done)}/
                                        {toKhmerDigits(m.total)}
                                    </span>
                                </div>
                                <div
                                    className="bar"
                                    role="progressbar"
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={percent}
                                >
                                    <div
                                        className={`bar__fill bar__fill--${info.fill}`}
                                        style={{ width: `${percent}%` }}
                                    />
                                </div>
                            </div>
                        </section>
                    );
                })}

                <section className="card badges">
                    <h2 className="badges__title">ផ្លាកសញ្ញាស្នាដៃ</h2>
                    <div className="badges__grid">
                        {badges.map((b) => (
                            <div
                                key={b.id}
                                className={`badge badge--${b.tone}${b.earned ? "" : " badge--locked"}`}
                            >
                                <span className="badge__icon">
                                    <Icon
                                        name={
                                            b.icon === "sound" ? "play" : b.icon
                                        }
                                        size={14}
                                    />
                                </span>
                                {b.label}
                            </div>
                        ))}
                    </div>
                    <p className="badges__note">{encouragement}</p>
                </section>

                <TabBar
                    variant="floating"
                    active="progress"
                    onChange={onChangeTab}
                />
            </div>
        </main>
    );
}
