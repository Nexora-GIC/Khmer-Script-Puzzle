import { Icon, type IconName } from "../../components/Icon";
import { Cloud, Hills } from "../../components/Scenery";
import "../../components/ui.css";
import "../../components/game.css";

export interface SoundSettings {
    music: boolean;
    sound: boolean;
    voice: boolean;
}

export type AccountType = "guest" | "student";

interface SettingScreenProps {
    settings: SoundSettings;
    onChangeSettings: (next: SoundSettings) => void;
    accountType: AccountType;
    /** Shown for a student account */
    studentName?: string;
    onBack: () => void;
    onLogin: () => void;
    onLogout: () => void;
}

const ROWS: {
    key: keyof SoundSettings;
    label: string;
    icon: IconName;
    tone: string;
}[] = [
    {
        key: "music",
        label: "តន្ត្រី",
        icon: "music",
        tone: "var(--yellow-tint)",
    },
    { key: "sound", label: "សំឡេង", icon: "sound", tone: "var(--orange-tint)" },
    { key: "voice", label: "សំឡេងអាន", icon: "mic", tone: "var(--sky-tint)" },
];

/** Sound switches and account (guest / student). */
export function SettingScreen({
    settings,
    onChangeSettings,
    accountType,
    studentName,
    onBack,
    onLogin,
    onLogout,
}: SettingScreenProps) {
    const isGuest = accountType === "guest";

    return (
        <main className="screen scene">
            <Hills />
            <div className="scene__wrap">
                <Cloud className="cloud--right" />
                <header className="settings__head">
                    <button
                        type="button"
                        className="icon-btn"
                        onClick={onBack}
                        aria-label="ថយក្រោយ"
                    >
                        <Icon name="back" size={22} />
                    </button>
                    <h1 className="settings__title">ការកំណត់</h1>
                </header>

                <section className="settings__intro">
                    <img src="/images/mascot-elephant-big.png" alt="" />
                    <p>កែសម្រួលសំឡេង និងគណនីរបស់អ្នកនៅទីនេះ!</p>
                </section>

                <section className="card card--thick settings__list">
                    {ROWS.map((r) => (
                        <div key={r.key} className="toggle-row">
                            <span
                                className="toggle-row__icon"
                                style={{ background: r.tone }}
                            >
                                <Icon name={r.icon} size={20} />
                            </span>
                            <span className="toggle-row__label">{r.label}</span>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={settings[r.key]}
                                aria-label={r.label}
                                className="switch"
                                onClick={() =>
                                    onChangeSettings({
                                        ...settings,
                                        [r.key]: !settings[r.key],
                                    })
                                }
                            />
                        </div>
                    ))}
                </section>

                <section className="card card--thick">
                    <div className="account__head">
                        <p className="account__label">គណនីបច្ចុប្បន្ន</p>
                        <div className="segmented">
                            <button
                                type="button"
                                aria-pressed={isGuest}
                                onClick={() => !isGuest && onLogout()}
                            >
                                ភ្ញៀវ
                            </button>
                            <button
                                type="button"
                                aria-pressed={!isGuest}
                                onClick={() => isGuest && onLogin()}
                            >
                                សិស្ស
                            </button>
                        </div>
                    </div>

                    <div className="account__who">
                        <span className="account__avatar">
                            <Icon name="user" size={22} />
                        </span>
                        <div>
                            <p className="account__name">
                                {isGuest
                                    ? "គណនីភ្ញៀវ"
                                    : (studentName ?? "គណនីសិស្ស")}
                            </p>
                            <p className="account__sub">
                                {isGuest
                                    ? "កំពុងលេងដោយមិនបាច់ចុះឈ្មោះ"
                                    : "កំពុងចូលជាសិស្ស"}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className={`btn btn--primary account__btn${isGuest ? "" : " account__btn--out"}`}
                        onClick={isGuest ? onLogin : onLogout}
                    >
                        <Icon name="logIn" size={22} />
                        {isGuest ? "ចូលគណនី" : "ចាកចេញ"}
                    </button>
                </section>

                <p className="credit settings__credit">By NEXORA</p>
            </div>
        </main>
    );
}
