import { GameHeader, type Mascot } from "../../components/GameHeader";
import { Icon } from "../../components/Icon";
import "../../components/ui.css";
import "../../components/game.css";

export interface ChoiceOption {
    id: string;
    /** Used for the accessible name, e.g. "មាន់" */
    label: string;
    /** Picture URL. Leave out to show an empty card. */
    image?: string;
}

export type AnswerStatus = "idle" | "correct" | "wrong";

export interface PictureChoiceScreenProps {
    level: number;
    /** 0 – 1 */
    progress: number;
    stars: number;
    /** Up to 4 pictures, shown as a 2 × 2 grid */
    options: ChoiceOption[];
    selectedId?: string;
    status?: AnswerStatus;
    onSelect: (id: string) => void;
    onPlaySound?: () => void;
    onBack: () => void;
    onNext: () => void;
    title?: string;
    instruction?: string;
    mascot?: Mascot;
    correctText?: string;
    wrongText?: string;
}

/** "Listen and choose the right picture" layout used by MatchScreen. */
export function PictureChoiceScreen({
    level,
    progress,
    stars,
    options,
    selectedId,
    status = "idle",
    onSelect,
    onPlaySound,
    onBack,
    onNext,
    title = "ស្តាប់ និងជ្រើសរើស",
    instruction = "ស្តាប់ ហើយជ្រើសរើសរូបភាព ត្រឹមត្រូវ",
    mascot = "frog",
    correctText = "ល្អណាស់! ពូកែមែនទែន!",
    wrongText = "ស្ទើរតែត្រូវហើយ! សាកល្បងម្តងទៀត",
}: PictureChoiceScreenProps) {
    return (
        <main className="screen game">
            <div className="game__wrap">
                <GameHeader
                    level={level}
                    progress={progress}
                    stars={stars}
                    title={title}
                    instruction={instruction}
                    mascot={mascot}
                    onBack={onBack}
                    onPlaySound={onPlaySound}
                />

                <div className="choice">
                    {options.slice(0, 4).map((o) => {
                        const selected = o.id === selectedId;
                        return (
                            <button
                                key={o.id}
                                type="button"
                                className={`choice__card${selected && status === "wrong" ? " choice__card--wrong" : ""}`}
                                aria-pressed={selected}
                                aria-label={o.label}
                                onClick={() => onSelect(o.id)}
                            >
                                <span
                                    className="choice__pic"
                                    style={
                                        o.image
                                            ? {
                                                  backgroundImage: `url(${o.image})`,
                                              }
                                            : undefined
                                    }
                                />
                                {selected && (
                                    <span className="choice__check">
                                        <Icon name="check" size={16} />
                                    </span>
                                )}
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
                        {status === "correct" ? correctText : wrongText}
                    </div>
                )}

                <button
                    type="button"
                    className="btn btn--primary btn--lg"
                    disabled={status !== "correct"}
                    onClick={onNext}
                >
                    បន្ទាប់
                    <Icon name="arrowRight" size={22} />
                </button>
            </div>
        </main>
    );
}
