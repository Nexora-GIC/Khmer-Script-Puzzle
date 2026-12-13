import type { ReactNode } from "react";
import { Icon } from "../../components/Icon";
import { Cloud, Hills } from "../../components/Scenery";
import "../../components/ui.css";
import "../../components/game.css";
import { toKhmerDigits } from "../dashboard/khmerDigits";

interface GameResultScreenProps {
    /** e.g. "កម្រិតទី ១ • អក្សរ ក" */
    levelLabel: string;
    /** 0 – 3 stars earned */
    starsEarned: 0 | 1 | 2 | 3;
    correct: number;
    total: number;
    /** Stars added to the child's total (shown as +៣) */
    starsGained: number;
    score: number;
    message?: string;
    /** Optional picture / illustration inside the big blue panel */
    children?: ReactNode;
    onHome: () => void;
    onNextLevel: () => void;
    onReplay: () => void;
}

function BigStar({ filled, big }: { filled: boolean; big?: boolean }) {
    return (
        <svg
            className={`result__star${big ? " result__star--big" : ""}`}
            viewBox="0 0 24 24"
            aria-hidden="true"
        >
            <path
                d="m12 2.6 2.8 5.9 6.4.9-4.6 4.5 1.1 6.4L12 17.2l-5.7 3.1 1.1-6.4L2.8 9.4l6.4-.9L12 2.6z"
                fill={filled ? "#FFDA73" : "#F6F0E6"}
                stroke="#26332D"
                strokeWidth="1.6"
                strokeLinejoin="round"
            />
            {filled && (
                <path
                    d="M8.3 9.8l2-1.2"
                    stroke="#FFF9EF"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                />
            )}
        </svg>
    );
}

/** Shown when a level is finished. */
export function GameResultScreen({
    levelLabel,
    starsEarned,
    correct,
    total,
    starsGained,
    score,
    message = "ពូកែណាស់! តោះបន្តហាត់រៀនអក្សរខ្មែរទៀតណា!",
    children,
    onHome,
    onNextLevel,
    onReplay,
}: GameResultScreenProps) {
    return (
        <main className="screen scene">
            <Hills />
            <div className="scene__wrap">
                <Cloud className="cloud--left" />
                <span
                    className="result__confetti"
                    style={{
                        top: 58,
                        left: "48%",
                        width: 8,
                        height: 8,
                        background: "#FF7777",
                    }}
                />
                <span
                    className="result__confetti"
                    style={{
                        top: 82,
                        right: 32,
                        width: 10,
                        height: 10,
                        background: "#F5A35E",
                    }}
                />
                <span
                    className="result__confetti"
                    style={{
                        top: 118,
                        left: 22,
                        width: 10,
                        height: 16,
                        borderRadius: 6,
                        background: "#58C78B",
                    }}
                />
                <span
                    className="result__confetti"
                    style={{
                        top: 160,
                        right: 26,
                        width: 10,
                        height: 10,
                        background: "#FFDA73",
                    }}
                />

                <header className="result__top">
                    <button
                        type="button"
                        className="pill result__home"
                        onClick={onHome}
                    >
                        <Icon name="homeLine" size={20} />
                        ទំព័រដើម
                    </button>
                    <span className="pill result__level">
                        <span className="result__dot" />
                        {levelLabel}
                    </span>
                </header>

                <h1 className="result__title">ធ្វើបានល្អណាស់!</h1>
                <div
                    className="result__stars"
                    role="img"
                    aria-label={`ផ្កាយ ${starsEarned} ក្នុងចំណោម ៣`}
                >
                    <BigStar filled={starsEarned >= 1} />
                    <BigStar filled={starsEarned >= 2} big />
                    <BigStar filled={starsEarned >= 3} />
                </div>

                <section className="result__card">
                    <div className="result__panel">{children}</div>

                    <div className="result__stats">
                        <div className="stat stat--yellow">
                            <span className="stat__label">ចម្លើយត្រូវ</span>
                            <span className="stat__value">
                                {toKhmerDigits(correct)}/{toKhmerDigits(total)}
                            </span>
                        </div>
                        <div className="stat stat--mint">
                            <span className="stat__label">ផ្កាយទទួល</span>
                            <span className="stat__value">
                                +{toKhmerDigits(starsGained)}
                            </span>
                        </div>
                        <div className="stat stat--orange">
                            <span className="stat__label">ពិន្ទុសរុប</span>
                            <span className="stat__value">
                                {toKhmerDigits(score)}
                            </span>
                        </div>
                    </div>

                    <p className="result__message">{message}</p>
                </section>

                <div className="result__actions">
                    <button
                        type="button"
                        className="btn btn--primary btn--lg"
                        onClick={onNextLevel}
                    >
                        កម្រិតបន្ទាប់
                        <Icon name="arrowRight" size={22} />
                    </button>
                    <div className="result__row">
                        <button
                            type="button"
                            className="btn btn--secondary"
                            onClick={onReplay}
                        >
                            <Icon name="refresh" size={20} />
                            លេងម្តងទៀត
                        </button>
                        <button
                            type="button"
                            className="btn btn--secondary"
                            onClick={onHome}
                        >
                            <Icon name="homeLine" size={20} />
                            ទំព័រដើម
                        </button>
                    </div>
                </div>
            </div>
        </main>
    );
}
