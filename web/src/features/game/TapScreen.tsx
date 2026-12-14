import { useState } from "react";
import { GameHeader } from "../../components/GameHeader";
import { Icon } from "../../components/Icon";
import "../../components/ui.css";
import "../../components/game.css";

export interface TapScreenProps {
    level: number;
    /** 0 – 1 */
    progress: number;
    stars: number;
    /** Picture of the word, e.g. "/images/pic-fish.jpg" */
    image?: string;
    /** Name of the picture for screen readers, e.g. "ត្រី" */
    imageLabel?: string;
    /** The word to build, e.g. "ត្រី" */
    answer: string;
    /**
     * Letter tiles, in the order they are shown (put the right ones and some
     * extra ones in, mixed up). A tile can hold more than one character,
     * e.g. "្រ" (coeng + ro) for a subscript.
     * Example for ត្រី: ["ត", "្រ", "ី", "ក", "ា", "ម"]
     */
    tiles: string[];
    onBack: () => void;
    onPlaySound?: () => void;
    /** Called after a correct answer, when the child taps "next". */
    onNext: () => void;
    /** Called every time the child checks, with the result. */
    onCheck?: (correct: boolean, built: string) => void;
}

type Status = "idle" | "correct" | "wrong";

/** Khmer vowel signs, subscripts and other marks that sit on a consonant. */
const isMark = (s: string) => /^[ា-៓៝]/.test(s);

/** Show a dotted circle under marks so they are visible on their own (◌ា). */
const showTile = (s: string) => (isMark(s) ? "◌" + s : s);

/** Build-the-word game: tap the letter tiles in order to spell the picture. */
export function TapScreen({
    level,
    progress,
    stars,
    image,
    imageLabel,
    answer,
    tiles,
    onBack,
    onPlaySound,
    onNext,
    onCheck,
}: TapScreenProps) {
    // indexes of the tiles the child has tapped, in tap order
    const [picked, setPicked] = useState<number[]>([]);
    const [status, setStatus] = useState<Status>("idle");

    const built = picked.map((i) => tiles[i]).join("");

    const toggle = (i: number) => {
        if (status === "correct") return;
        setStatus("idle");
        setPicked((prev) =>
            prev.includes(i) ? prev.filter((p) => p !== i) : [...prev, i],
        );
    };

    const reset = () => {
        setStatus("idle");
        setPicked([]);
    };

    const check = () => {
        // NFC so the same word typed in a different order of code points still matches
        const ok = built.normalize("NFC") === answer.normalize("NFC");
        setStatus(ok ? "correct" : "wrong");
        onCheck?.(ok, built);
    };

    return (
        <main className="screen game">
            <div className="game__wrap">
                <GameHeader
                    level={level}
                    progress={progress}
                    stars={stars}
                    title="ផ្គុំអក្សរ"
                    instruction="ផ្គុំអក្សរឱ្យបានត្រឹមត្រូវ"
                    mascot="bear"
                    onBack={onBack}
                    onPlaySound={onPlaySound}
                />

                <div className="tap">
                    {image && (
                        <div className="tap__picture">
                            <img src={image} alt={imageLabel ?? ""} />
                        </div>
                    )}

                    <output
                        className={`tap__answer${status !== "idle" ? ` tap__answer--${status}` : ""}`}
                        aria-live="polite"
                    >
                        {built || (
                            <span className="tap__placeholder">
                                ចុចអក្សរខាងក្រោម
                            </span>
                        )}
                    </output>

                    <div className="tap__tiles">
                        {tiles.map((t, i) => {
                            const on = picked.includes(i);
                            return (
                                <button
                                    key={i}
                                    type="button"
                                    className={`tap__tile${isMark(t) ? " tap__tile--mark" : ""}`}
                                    aria-pressed={on}
                                    aria-label={t}
                                    onClick={() => toggle(i)}
                                >
                                    {showTile(t)}
                                </button>
                            );
                        })}
                    </div>

                    {status !== "idle" && (
                        <div
                            className={`banner${status === "wrong" ? " banner--wrong" : ""}`}
                            role="status"
                        >
                            <span className="banner__dot">
                                <Icon name="star" size={16} />
                            </span>
                            {status === "correct"
                                ? "ល្អណាស់! ពូកែមែនទែន!"
                                : "ស្ទើរតែត្រូវហើយ! សាកល្បងម្តងទៀត"}
                        </div>
                    )}
                </div>

                <div className="tap__actions">
                    <button
                        type="button"
                        className="btn btn--secondary"
                        onClick={reset}
                        disabled={picked.length === 0}
                    >
                        <Icon name="refresh" size={20} />
                        សារឡើងវិញ
                    </button>

                    {status === "correct" ? (
                        <button
                            type="button"
                            className="btn btn--primary"
                            onClick={onNext}
                        >
                            បន្ទាប់
                            <Icon name="arrowRight" size={22} />
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="btn btn--primary"
                            onClick={check}
                            disabled={picked.length === 0}
                        >
                            ពិនិត្យ
                            <Icon name="checkCircle" size={22} />
                        </button>
                    )}
                </div>
            </div>
        </main>
    );
}
