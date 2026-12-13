import { useState, type FormEvent } from "react";
import { Icon } from "../../components/Icon";
import "../../components/ui.css";
import "./auth.css";

interface LoginScreenProps {
    onBack: () => void;
    onSubmit: (username: string, password: string) => void;
    /** Error message to show under the form (e.g. wrong password). */
    error?: string;
    loading?: boolean;
}

export function LoginScreen({
    onBack,
    onSubmit,
    error,
    loading = false,
}: LoginScreenProps) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const canSubmit = username.trim() !== "" && password !== "" && !loading;

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (canSubmit) onSubmit(username.trim(), password);
    };

    return (
        <main className="screen login">
            <header className="login__top">
                <button
                    type="button"
                    className="icon-btn"
                    onClick={onBack}
                    aria-label="ថយក្រោយ"
                >
                    <Icon name="back" size={22} />
                </button>
                <h1 className="login__title">ចូលគណនី</h1>
            </header>

            <div
                className="login__banner"
                style={{ backgroundImage: "url(/images/login-banner.png)" }}
                aria-hidden="true"
            />

            <form className="login__card" onSubmit={handleSubmit} noValidate>
                <label className="field">
                    <span className="field__label">ឈ្មោះអ្នកប្រើ</span>
                    <span className="field__box">
                        <Icon name="user" size={20} />
                        <input
                            type="text"
                            autoComplete="username"
                            placeholder="ឧ. កុមារ_សុខ"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                        />
                    </span>
                </label>

                <label className="field">
                    <span className="field__label">ពាក្យសម្ងាត់</span>
                    <span
                        className={`field__box${error ? " field__box--error" : ""}`}
                    >
                        <Icon name="lock" size={20} />
                        <input
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            placeholder="••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <button
                            type="button"
                            className="field__toggle"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={
                                showPassword
                                    ? "លាក់ពាក្យសម្ងាត់"
                                    : "បង្ហាញពាក្យសម្ងាត់"
                            }
                        >
                            <Icon
                                name={showPassword ? "eyeOff" : "eye"}
                                size={20}
                            />
                        </button>
                    </span>
                </label>

                {error && (
                    <p className="login__error" role="alert">
                        {error}
                    </p>
                )}

                <button
                    type="submit"
                    className="btn btn--primary login__submit"
                    disabled={!canSubmit}
                >
                    ចូលលេង
                </button>
            </form>

            <aside className="login__hint">
                <span className="login__hint-icon">
                    <Icon name="cap" size={20} />
                </span>
                <p>ភ្លេចពាក្យសម្ងាត់មែនទេ? សូមសួរលោកគ្រូ ឬអ្នកគ្រូរបស់អ្នក!</p>
            </aside>
        </main>
    );
}
