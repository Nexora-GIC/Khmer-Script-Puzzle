import { useState, type CSSProperties } from "react";
import { APP_NAME } from "../../config";
import { Icon } from "../../components/Icon";
import "../../components/ui.css";
import "./auth.css";

interface WelcomeScreenProps {
    onPlay: () => void;
    /** Called when the sound button is toggled (true = sound on). */
    onToggleSound?: (soundOn: boolean) => void;
}

// Floating letter tiles around the title.
// x / y are the tile centre in % of the title box (.welcome__stage).
const TILES = [
    { ch: "ក", tone: "orange", x: 10, y: 22, size: 48, rot: -8 },
    { ch: "ខ", tone: "yellow", x: 90, y: 20, size: 46, rot: 10 },
    { ch: "គ", tone: "cream", x: 16, y: 80, size: 42, rot: -6 },
    { ch: "ឃ", tone: "green", x: 84, y: 78, size: 44, rot: -10 },
    { ch: "ង", tone: "cream", x: 50, y: 90, size: 42, rot: 6 },
] as const;

export function WelcomeScreen({ onPlay, onToggleSound }: WelcomeScreenProps) {
    const [soundOn, setSoundOn] = useState(true);

    const toggleSound = () => {
        const next = !soundOn;
        setSoundOn(next);
        onToggleSound?.(next);
    };

    return (
        <main className="screen welcome">
            <div
                className="screen__bg"
                style={
                    {
                        "--bg": "url(/images/welcome-bg.png)",
                        "--bg-wide": "url(/images/home-hero.png)",
                    } as CSSProperties
                }
            />

            <header className="welcome__top">
                <button
                    type="button"
                    className="icon-btn"
                    onClick={toggleSound}
                    aria-label={soundOn ? "បិទសំឡេង" : "បើកសំឡេង"}
                    aria-pressed={!soundOn}
                >
                    <Icon name={soundOn ? "sound" : "soundOff"} size={22} />
                </button>
            </header>

            <p className="pill welcome__tag">រៀនអក្សរខ្មែរ ដោយភាពរីករាយ</p>

            <div className="welcome__stage">
                <h1 className="welcome__title">{APP_NAME}</h1>

                {TILES.map((t) => (
                    <span
                        key={t.ch}
                        className={`welcome__tile welcome__tile--${t.tone}`}
                        style={
                            {
                                left: `${t.x}%`,
                                top: `${t.y}%`,
                                "--size": `${t.size}px`,
                                transform: `translate(-50%, -50%) rotate(${t.rot}deg)`,
                            } as CSSProperties
                        }
                        aria-hidden="true"
                    >
                        {t.ch}
                    </span>
                ))}
            </div>

            <button
                type="button"
                className="btn btn--primary welcome__cta"
                onClick={onPlay}
            >
                <span>តោះលេង!</span>
                <span
                    className="btn__dot btn__dot--orange"
                    style={{ width: 44, height: 44 }}
                >
                    <Icon name="play" size={20} />
                </span>
            </button>

            <p className="credit welcome__credit">By NEXORA</p>
        </main>
    );
}
