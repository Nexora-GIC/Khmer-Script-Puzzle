import { Icon, type IconName } from "./Icon";
import "./tabbar.css";

export type HomeTab = "home" | "levels" | "progress";

const FLOATING_ICON: Record<HomeTab, IconName> = {
    home: "homeLine",
    levels: "list",
    progress: "starLine",
};

const TABS: { tab: HomeTab; label: string; icon: IconName }[] = [
    { tab: "home", label: "ទំព័រដើម", icon: "home" },
    { tab: "levels", label: "កម្រិត", icon: "map" },
    { tab: "progress", label: "វឌ្ឍនភាព", icon: "trophy" },
];

interface TabBarProps {
    active: HomeTab;
    onChange?: (tab: HomeTab) => void;
    /** 'floating' = rounded card that hovers above the content (progress screen) */
    variant?: "bar" | "floating";
}

/** Bottom navigation shared by Home, Levels and Progress screens. */
export function TabBar({ active, onChange, variant = "bar" }: TabBarProps) {
    return (
        <nav
            className={`tabbar${variant === "floating" ? " tabbar--floating" : ""}`}
            aria-label="ម៉ឺនុយ"
        >
            {TABS.map((t) => (
                <button
                    key={t.tab}
                    type="button"
                    className={`tabbar__item${t.tab === active ? " tabbar__item--active" : ""}`}
                    aria-current={t.tab === active ? "page" : undefined}
                    onClick={() => onChange?.(t.tab)}
                >
                    <Icon
                        name={
                            variant === "floating"
                                ? FLOATING_ICON[t.tab]
                                : t.icon
                        }
                        size={20}
                    />
                    <span>{t.label}</span>
                </button>
            ))}
        </nav>
    );
}
