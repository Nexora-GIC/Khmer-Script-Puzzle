import { Icon, type IconName } from "../../components/Icon";
import "../../components/ui.css";
import "./dashboard.css";
import { toKhmerDigits } from "./khmerDigits";

export type GameMode = "listen" | "tap" | "trace" | "write";
export type HomeTab = "home" | "levels" | "progress";

interface ChildHomeMenuScreenProps {
    /** Child's name. Leave empty when playing as a guest. */
    playerName?: string;
    stars: number;
    level: number;
    /** Next lesson, e.g. "ព្យញ្ជនៈ: គ ឃ ង" */
    nextLesson: string;
    /** 0 – 1 */
    lessonProgress: number;
    activeTab?: HomeTab;
    onContinue: () => void;
    onSelectMode: (mode: GameMode) => void;
    onOpenSettings: () => void;
    onChangeTab?: (tab: HomeTab) => void;
}

const MODES: { mode: GameMode; label: string; tone: string; image: string }[] =
    [
        {
            mode: "listen",
            label: "ស្តាប់ និងជ្រើសរើស",
            tone: "sky",
            image: "/images/card-listen.png",
        },
        {
            mode: "tap",
            label: "ផ្គុំអក្សរ",
            tone: "orange",
            image: "/images/card-tap.png",
        },
        {
            mode: "trace",
            label: "គូសតាមអក្សរ",
            tone: "yellow",
            image: "/images/card-trace.png",
        },
        {
            mode: "write",
            label: "សរសេរអក្សរ",
            tone: "cream",
            image: "/images/card-write.png",
        },
    ];

const TABS: { tab: HomeTab; label: string; icon: IconName }[] = [
    { tab: "home", label: "ទំព័រដើម", icon: "home" },
    { tab: "levels", label: "កម្រិត", icon: "map" },
    { tab: "progress", label: "វឌ្ឍនភាព", icon: "trophy" },
];

export function ChildHomeMenuScreen({
    playerName,
    stars,
    level,
    nextLesson,
    lessonProgress,
    activeTab = "home",
    onContinue,
    onSelectMode,
    onOpenSettings,
    onChangeTab,
}: ChildHomeMenuScreenProps) {
    const isGuest = !playerName;
    const percent = Math.round(Math.min(1, Math.max(0, lessonProgress)) * 100);

    return (
        <main className="screen home">
            {/* ── top bar ── */}
            <header className="home__top">
                <img
                    className="home__avatar"
                    src="/images/avatar-bear.png"
                    alt=""
                />

                <div className="home__who">
                    <p className="home__hello">
                        សួស្តី{isGuest ? "!" : ` ${playerName}!`}
                    </p>
                    {isGuest && (
                        <span className="pill home__guest">
                            <Icon name="gamepad" size={13} />
                            លេងជាភ្ញៀវ
                        </span>
                    )}
                </div>

                <span
                    className="pill home__stars"
                    aria-label={`ផ្កាយ ${stars}`}
                >
                    <span className="home__star-dot">
                        <Icon name="star" size={12} />
                    </span>
                    {toKhmerDigits(stars)}
                </span>

                <button
                    type="button"
                    className="icon-btn"
                    onClick={onOpenSettings}
                    aria-label="ការកំណត់"
                >
                    <Icon name="settings" size={22} />
                </button>
            </header>

            {/* ── next lesson ── */}
            <section className="hero">
                <div
                    className="hero__art"
                    style={{ backgroundImage: "url(/images/home-hero.png)" }}
                >
                    <span className="pill hero__level">
                        <Icon name="flag" size={14} />
                        កម្រិត {toKhmerDigits(level)}
                    </span>
                </div>

                <div className="hero__body">
                    <div className="hero__text">
                        <p className="hero__label">មេរៀនបន្ទាប់</p>
                        <p className="hero__lesson">{nextLesson}</p>
                        <div
                            className="progress"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={percent}
                        >
                            <div
                                className="progress__fill"
                                style={{ width: `${percent}%` }}
                            />
                        </div>
                    </div>

                    <button
                        type="button"
                        className="btn btn--primary hero__cta"
                        onClick={onContinue}
                    >
                        បន្តការសិក្សា
                        <span
                            className="btn__dot btn__dot--orange"
                            style={{ width: 27, height: 27 }}
                        >
                            <Icon name="play" size={12} />
                        </span>
                    </button>
                </div>
            </section>

            {/* ── game modes ── */}
            <section className="modes">
                {MODES.map((m) => (
                    <button
                        key={m.mode}
                        type="button"
                        className={`mode mode--${m.tone}`}
                        onClick={() => onSelectMode(m.mode)}
                    >
                        <img className="mode__art" src={m.image} alt="" />
                        <span className="mode__label">{m.label}</span>
                    </button>
                ))}
            </section>

            {/* ── bottom navigation ── */}
            <nav className="tabbar" aria-label="ម៉ឺនុយ">
                {TABS.map((t) => (
                    <button
                        key={t.tab}
                        type="button"
                        className={`tabbar__item${t.tab === activeTab ? " tabbar__item--active" : ""}`}
                        aria-current={t.tab === activeTab ? "page" : undefined}
                        onClick={() => onChangeTab?.(t.tab)}
                    >
                        <Icon name={t.icon} size={20} />
                        <span>{t.label}</span>
                    </button>
                ))}
            </nav>
        </main>
    );
}
