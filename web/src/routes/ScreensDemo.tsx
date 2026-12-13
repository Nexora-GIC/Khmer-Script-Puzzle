import { useState } from "react";
import { WelcomeScreen } from "../features/auth/WelcomeScreen";
import { ChooseHowToPlayScreen } from "../features/auth/ChooseHowToPlayScreen";
import { LoginScreen } from "../features/auth/LoginScreen";
import { ChildHomeMenuScreen } from "../features/dashboard/ChildHomeMenuScreen";

type Step = "welcome" | "choose" | "login" | "home";
const STEPS: Step[] = ["welcome", "choose", "login", "home"];

/** Open one screen directly, e.g. http://localhost:5180/?screen=home */
function initialStep(): Step {
    const s = new URLSearchParams(window.location.search).get("screen");
    return STEPS.includes(s as Step) ? (s as Step) : "welcome";
}

/**
 * Temporary wiring so the four screens can be clicked through.
 * Replace with real routes (and real login) later.
 */
export function ScreensDemo() {
    const [step, setStep] = useState<Step>(initialStep);
    const [name, setName] = useState<string | undefined>(undefined);

    switch (step) {
        case "welcome":
            return <WelcomeScreen onPlay={() => setStep("choose")} />;

        case "choose":
            return (
                <ChooseHowToPlayScreen
                    onBack={() => setStep("welcome")}
                    onPlayAsGuest={() => {
                        setName(undefined);
                        setStep("home");
                    }}
                    onLogin={() => setStep("login")}
                />
            );

        case "login":
            return (
                <LoginScreen
                    onBack={() => setStep("choose")}
                    onSubmit={(username) => {
                        setName(username);
                        setStep("home");
                    }}
                />
            );

        case "home":
            return (
                <ChildHomeMenuScreen
                    playerName={name}
                    stars={12}
                    level={3}
                    nextLesson="ព្យញ្ជនៈ: គ ឃ ង"
                    lessonProgress={0.5}
                    onContinue={() => {}}
                    onSelectMode={() => {}}
                    onOpenSettings={() => setStep("welcome")}
                />
            );
    }
}
