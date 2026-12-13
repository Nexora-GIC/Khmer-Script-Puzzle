import { useRef, useState } from "react";
import { DrawingPad, type DrawingPadHandle } from "../../components/DrawingPad";
import { GameHeader } from "../../components/GameHeader";
import { Icon } from "../../components/Icon";
import "../../components/ui.css";
import "../../components/game.css";

interface WriteScreenProps {
    level: number;
    /** 0 – 1 */
    progress: number;
    stars: number;
    onBack: () => void;
    onPlaySound?: () => void;
    /** Called with a PNG data URL of what the child wrote */
    onCheck: (drawing: string) => void;
}

/** Hear a letter and write it from memory. */
export function WriteScreen({
    level,
    progress,
    stars,
    onBack,
    onPlaySound,
    onCheck,
}: WriteScreenProps) {
    const pad = useRef<DrawingPadHandle>(null);
    const [erasing, setErasing] = useState(false);
    const [strokes, setStrokes] = useState(0);

    return (
        <main className="screen game">
            <div className="game__wrap">
                <GameHeader
                    level={level}
                    progress={progress}
                    stars={stars}
                    title="សរសេរអក្សរ"
                    instruction="ស្តាប់ ហើយសរសេរអក្សរ"
                    mascot="elephant"
                    onBack={onBack}
                    onPlaySound={onPlaySound}
                />

                <section className="board">
                    <div className="board__area board__area--solid">
                        <span
                            className="board__line"
                            style={{ top: "37.5%" }}
                        />
                        <span className="board__line" style={{ top: "62%" }} />
                        <DrawingPad
                            ref={pad}
                            className="board__canvas"
                            tool={erasing ? "eraser" : "pen"}
                            color="#26332D"
                            penWidth={12}
                            onChange={setStrokes}
                        />
                    </div>

                    <div className="board__actions board__actions--even">
                        <button
                            type="button"
                            className="chip-btn"
                            onClick={() => pad.current?.undo()}
                            disabled={!strokes}
                        >
                            <Icon name="undo" size={18} />
                            ត្រឡប់
                        </button>
                        <button
                            type="button"
                            className={`chip-btn${erasing ? " chip-btn--on" : ""}`}
                            aria-pressed={erasing}
                            onClick={() => setErasing((v) => !v)}
                        >
                            <Icon name="eraser" size={18} />
                            ជ័រលុប
                        </button>
                        <button
                            type="button"
                            className="chip-btn"
                            onClick={() => pad.current?.clear()}
                        >
                            <Icon name="refresh" size={18} />
                            សម្អាត
                        </button>
                    </div>
                </section>

                <div className="banner banner--hint">
                    <span className="banner__dot">
                        <Icon name="pencil" size={15} />
                    </span>
                    សរសេរលើផ្ទាំងខាងលើ រួចចុច «ពិនិត្យ»!
                </div>

                <button
                    type="button"
                    className="btn btn--primary btn--lg"
                    onClick={() => onCheck(pad.current?.toDataURL() ?? "")}
                >
                    ពិនិត្យ
                    <Icon name="checkCircle" size={24} />
                </button>
            </div>
        </main>
    );
}
