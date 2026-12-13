import { Icon } from "./Icon";
import { toKhmerDigits } from "../features/dashboard/khmerDigits";
import "./game.css";

export type Mascot = "frog" | "bear" | "rabbit" | "elephant";

const MASCOT_IMAGE: Record<Mascot, string> = {
    frog: "/images/mascot-frog.png",
    bear: "/images/mascot-bear.png",
    rabbit: "/images/mascot-rabbit.png",
    elephant: "/images/mascot-elephant.png",
};

interface GameHeaderProps {
    level: number;
    /** 0 – 1 */
    progress: number;
    stars: number;
    /** Screen title, e.g. "ស្តាប់ និងជ្រើសរើស" */
    title: string;
    /** Instruction shown in the card under the title */
    instruction: string;
    mascot: Mascot;
    onBack: () => void;
    onPlaySound?: () => void;
}

/**
 * Top part shared by the four game screens
 * (back button, level, progress, stars, title and the instruction card).
 */
export function GameHeader({
    level,
    progress,
    stars,
    title,
    instruction,
    mascot,
    onBack,
    onPlaySound,
}: GameHeaderProps) {
    const percent = Math.round(Math.min(1, Math.max(0, progress)) * 100);

    return (
        <header className="gh">
            <div className="gh__bar">
                <button
                    type="button"
                    className="icon-btn"
                    onClick={onBack}
                    aria-label="ថយក្រោយ"
                >
                    <Icon name="back" size={22} />
                </button>

                <div className="gh__level">
                    <span className="gh__level-pill">
                        កម្រិត {toKhmerDigits(level)}
                    </span>
                    <div
                        className="gh__progress"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percent}
                    >
                        <div
                            className="gh__progress-fill"
                            style={{ width: `${percent}%` }}
                        />
                    </div>
                </div>

                <span className="pill gh__stars" aria-label={`ផ្កាយ ${stars}`}>
                    <span className="gh__star-dot">
                        <Icon name="star" size={11} />
                    </span>
                    {toKhmerDigits(stars)}
                </span>
            </div>

            <h1 className="gh__title">{title}</h1>

            <section className="gh__prompt">
                <img className="gh__mascot" src={MASCOT_IMAGE[mascot]} alt="" />
                <p className="gh__instruction">{instruction}</p>
                <button
                    type="button"
                    className="gh__sound"
                    onClick={onPlaySound}
                    aria-label="ស្តាប់ម្តងទៀត"
                >
                    <Icon name="sound" size={26} />
                </button>
            </section>
        </header>
    );
}
