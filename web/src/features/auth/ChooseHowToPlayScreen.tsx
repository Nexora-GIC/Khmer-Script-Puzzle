import type { CSSProperties } from "react";
import { Icon } from "../../components/Icon";
import "../../components/ui.css";
import "./auth.css";

interface ChooseHowToPlayScreenProps {
    onBack: () => void;
    /** "លេងភ្លាមៗ" - play right away as a guest. */
    onPlayAsGuest: () => void;
    /** "ចូលគណនី" - go to the login screen. */
    onLogin: () => void;
}

export function ChooseHowToPlayScreen({
    onBack,
    onPlayAsGuest,
    onLogin,
}: ChooseHowToPlayScreenProps) {
    return (
        <main className="screen choose">
            <div
                className="screen__bg"
                style={
                    {
                        "--bg": "url(/images/choose-bg.png)",
                        "--bg-wide": "url(/images/home-hero.png)",
                    } as CSSProperties
                }
            />

            <header className="choose__top">
                <button
                    type="button"
                    className="icon-btn"
                    onClick={onBack}
                    aria-label="ថយក្រោយ"
                >
                    <Icon name="back" size={22} />
                </button>
            </header>

            <h1 className="pill choose__title">តោះចាប់ផ្តើម!</h1>

            <div className="choose__actions">
                <button
                    type="button"
                    className="btn btn--primary choose__guest"
                    onClick={onPlayAsGuest}
                >
                    <span
                        className="btn__dot btn__dot--orange"
                        style={{ width: 42, height: 42 }}
                    >
                        <Icon name="gamepad" size={22} />
                    </span>
                    <span className="choose__label">លេងភ្លាមៗ</span>
                    <span
                        className="btn__dot btn__dot--cream"
                        style={{ width: 34, height: 34 }}
                    >
                        <Icon name="arrowRight" size={18} />
                    </span>
                </button>

                <button
                    type="button"
                    className="btn btn--secondary choose__login"
                    onClick={onLogin}
                >
                    <span
                        className="btn__dot btn__dot--sky"
                        style={{ width: 38, height: 38 }}
                    >
                        <Icon name="user" size={20} />
                    </span>
                    <span className="choose__label">ចូលគណនី</span>
                    <span style={{ width: 38 }} aria-hidden="true" />
                </button>
            </div>

            <p className="credit choose__credit">By NEXORA</p>
        </main>
    );
}
