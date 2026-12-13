import { createContext, useContext, useState, type ReactNode } from "react";
import type { SoundSettings } from "../features/dashboard/SettingScreen";

interface Player {
    /** Logged-in student's name; undefined = playing as a guest. */
    name?: string;
    setName: (name: string | undefined) => void;
    sound: SoundSettings;
    setSound: (sound: SoundSettings) => void;
}

const PlayerContext = createContext<Player | null>(null);

/**
 * Who is playing, shared by all pages.
 * For now it only lives in memory (a page refresh = guest again).
 * Replace with the real login session from the API later.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
    const [name, setName] = useState<string | undefined>();
    const [sound, setSound] = useState<SoundSettings>({
        music: true,
        sound: true,
        voice: false,
    });

    return (
        <PlayerContext.Provider value={{ name, setName, sound, setSound }}>
            {children}
        </PlayerContext.Provider>
    );
}

export function usePlayer() {
    const player = useContext(PlayerContext);
    if (!player) throw new Error("usePlayer must be used inside <PlayerProvider>");
    return player;
}
