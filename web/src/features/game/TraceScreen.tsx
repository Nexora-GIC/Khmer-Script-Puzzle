import { useRef, useState } from "react";
import { DrawingPad, type DrawingPadHandle } from "../../components/DrawingPad";
import { GameHeader } from "../../components/GameHeader";
import { Icon } from "../../components/Icon";
import "../../components/ui.css";
import "../../components/game.css";
import { toKhmerDigits } from "../dashboard/khmerDigits";
import { KA_GUIDE } from "./kaGuide";

interface TraceScreenProps {
    level: number;
    /** 0 – 1 */
    progress: number;
    stars: number;
    /** Letter being traced (the guide drawing is for ក) */
    letter?: string;
    /** Current stage and total stages, e.g. 2 of 3 */
    step: number;
    totalSteps: number;
    onBack: () => void;
    onPlaySound?: () => void;
    /** Called with a PNG data URL of what the child drew */
    onCheck: (drawing: string) => void;
}

/** Trace the letter by following the numbered guide. */
export function TraceScreen({
    level,
    progress,
    stars,
    letter = "ក",
    step,
    totalSteps,
    onBack,
    onPlaySound,
    onCheck,
}: TraceScreenProps) {
    const pad = useRef<DrawingPadHandle>(null);
    const [strokes, setStrokes] = useState(0);

    return (
        <main className="screen game">
            <div className="game__wrap">
                <GameHeader
                    level={level}
                    progress={progress}
                    stars={stars}
                    title="គូសតាមអក្សរ"
                    instruction="គូសតាមគំរូអក្សរ"
                    mascot="rabbit"
                    onBack={onBack}
                    onPlaySound={onPlaySound}
                />

                <section className="board">
                    <div className="board__head">
                        <span>អក្សរគំរូ: {letter}</span>
                        <span className="board__stage">
                            ដំណាក់កាល {toKhmerDigits(step)} /{" "}
                            {toKhmerDigits(totalSteps)}
                        </span>
                    </div>

                    <div className="board__area">
                        <svg
                            className="board__guide"
                            viewBox={KA_GUIDE.viewBox}
                            preserveAspectRatio="xMidYMid meet"
                            aria-hidden="true"
                        >
                            <path
                                d={KA_GUIDE.baseline}
                                stroke="#B9E5EF"
                                strokeWidth="3.1"
                            />
                            <path d={KA_GUIDE.letter} fill="#E7E2D8" />
                            {KA_GUIDE.strokes.map((s) => (
                                <g key={s.label}>
                                    <path
                                        d={s.path}
                                        stroke={s.color}
                                        strokeWidth={s.width}
                                        strokeLinecap="round"
                                        fill="none"
                                    />
                                    <path
                                        d={s.arrow}
                                        fill={s.color}
                                        stroke="#26332D"
                                        strokeWidth="1.55"
                                    />
                                    <circle
                                        cx={s.start[0]}
                                        cy={s.start[1]}
                                        r="16"
                                        fill={s.fill}
                                        stroke="#26332D"
                                        strokeWidth="2.6"
                                    />
                                    <text
                                        x={s.start[0]}
                                        y={s.start[1] + 6}
                                        textAnchor="middle"
                                        fontSize="17"
                                        fontWeight="700"
                                        fill="#26332D"
                                        style={{ fontFamily: "var(--font-khmer)" }}
                                    >
                                        {s.label}
                                    </text>
                                </g>
                            ))}
                        </svg>
                        <DrawingPad
                            ref={pad}
                            className="board__canvas"
                            color="#26332D"
                            penWidth={10}
                            onChange={setStrokes}
                        />
                    </div>

                    <div className="board__actions">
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
                            className="chip-btn"
                            onClick={() => pad.current?.clear()}
                        >
                            <Icon name="refresh" size={18} />
                            សារឡើងវិញ
                        </button>
                    </div>
                </section>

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
