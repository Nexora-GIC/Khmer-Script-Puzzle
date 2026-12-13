import { useEffect, useRef, type CSSProperties } from "react";
import { Icon } from "../../components/Icon";
import { TabBar, type HomeTab } from "../../components/TabBar";
import "../../components/ui.css";
import "./levels.css";
import { toKhmerDigits } from "./khmerDigits";

export type LevelStatus = "done" | "current" | "locked";

export interface LevelInfo {
    id: number;
    status: LevelStatus;
    /** 0 – 3, only used when status is "done" */
    stars?: number;
}

interface LevelSelectionScreenProps {
    /** Any number of levels, in order (level 1 first). */
    levels: LevelInfo[];
    /** Total stars the child has collected (top-right counter). */
    totalStars: number;
    onBack: () => void;
    onSelectLevel: (id: number) => void;
    onChangeTab?: (tab: HomeTab) => void;
}

// ───── road layout ─────
/** Vertical distance between two levels, in px. */
const ROW = 130;
/** Space above the last level and below level 1 (room for the tab bar). */
const PAD_TOP = 90;
const PAD_BOTTOM = 150;

/** Left / right position of level n (1-based) on the road, in % of the width. */
const xOf = (n: number) => 50 + 26 * Math.sin((n - 1) * 1.15);

/**
 * Level map. Level 1 is at the bottom and the road winds up the screen,
 * so it works for any number of levels — the page simply gets longer.
 */
export function LevelSelectionScreen({
    levels,
    totalStars,
    onBack,
    onSelectLevel,
    onChangeTab,
}: LevelSelectionScreenProps) {
    const currentRef = useRef<HTMLButtonElement>(null);
    const count = levels.length;
    const height = PAD_TOP + Math.max(0, count - 1) * ROW + PAD_BOTTOM;

    // centre of level n: x in %, y in px from the top of the map
    const pos = (n: number) => ({
        x: xOf(n),
        y: PAD_TOP + (count - n) * ROW,
    });

    // open the screen scrolled to the level the child is on
    useEffect(() => {
        currentRef.current?.scrollIntoView({ block: "center" });
    }, []);

    // the road: a smooth curve through every level, from below level 1 to above the last
    // (SVG x runs 0–400 for 0–100 %, y is in px)
    let road = "";
    if (count > 0) {
        const first = pos(1);
        road = `M ${first.x * 4} ${first.y + ROW}`;
        let prev = { x: first.x, y: first.y + ROW };
        for (let n = 1; n <= count + 1; n++) {
            const p = n <= count ? pos(n) : { x: xOf(n), y: pos(count).y - ROW };
            road += ` C ${prev.x * 4} ${prev.y - ROW / 2}, ${p.x * 4} ${p.y + ROW / 2}, ${p.x * 4} ${p.y}`;
            prev = p;
        }
    }

    return (
        <main className="screen levels">
            <div
                className="screen__bg screen__bg--fixed"
                style={
                    {
                        "--bg": "url(/images/welcome-bg.png)",
                        "--bg-wide": "url(/images/home-hero.png)",
                    } as CSSProperties
                }
            />

            <header className="levels__top">
                <button
                    type="button"
                    className="icon-btn"
                    onClick={onBack}
                    aria-label="ថយក្រោយ"
                >
                    <Icon name="back" size={22} />
                </button>
                <h1 className="pill levels__title">ជ្រើសរើសកម្រិត</h1>
                <span
                    className="pill levels__stars"
                    aria-label={`ផ្កាយ ${totalStars}`}
                >
                    <span className="levels__star-dot">
                        <Icon name="star" size={11} />
                    </span>
                    {toKhmerDigits(totalStars)}
                </span>
            </header>

            <div className="levels__map" style={{ height }}>
                <svg
                    className="levels__road"
                    viewBox={`0 0 400 ${height}`}
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    <path d={road} className="levels__road-edge" />
                    <path d={road} className="levels__road-sand" />
                    <path d={road} className="levels__road-dash" />
                </svg>

                {levels.map((lv, i) => {
                    const n = i + 1;
                    const { x, y } = pos(n);
                    const locked = lv.status === "locked";

                    return (
                        <button
                            key={lv.id}
                            ref={lv.status === "current" ? currentRef : undefined}
                            type="button"
                            className={`node node--${lv.status}`}
                            style={{ left: `${x}%`, top: y }}
                            disabled={locked}
                            onClick={() => onSelectLevel(lv.id)}
                            aria-label={`កម្រិត ${lv.id}`}
                        >
                            <span className="node__num">
                                {toKhmerDigits(lv.id)}
                            </span>

                            {locked && (
                                <span className="node__lock">
                                    <Icon name="lock" size={12} />
                                </span>
                            )}

                            {lv.status === "current" && (
                                <span className="node__go">តោះ!</span>
                            )}

                            {lv.status === "done" && (
                                <span className="node__stars" aria-hidden="true">
                                    {[0, 1, 2].map((s) => (
                                        <span
                                            key={s}
                                            className={
                                                s < (lv.stars ?? 0) ? "on" : ""
                                            }
                                        >
                                            <Icon name="star" size={11} />
                                        </span>
                                    ))}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            <TabBar active="levels" onChange={onChangeTab} />
        </main>
    );
}
