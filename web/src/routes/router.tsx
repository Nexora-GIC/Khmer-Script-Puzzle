import {
    createBrowserRouter,
    Navigate,
    Outlet,
    ScrollRestoration,
} from "react-router";
import { PlayerProvider } from "../app/PlayerContext";
import {
    HomePage,
    LevelsPage,
    LoginPage,
    PlayPage,
    ProgressPage,
    ResultPage,
    SettingsPage,
    StartPage,
    WelcomePage,
} from "./pages";
import { PATHS } from "./paths";

/** Wraps every page: shared player state + scroll to top on a new page. */
function RootLayout() {
    return (
        <PlayerProvider>
            <ScrollRestoration />
            <Outlet />
        </PlayerProvider>
    );
}

export const router = createBrowserRouter([
    {
        element: <RootLayout />,
        children: [
            { path: PATHS.welcome, element: <WelcomePage /> },
            { path: PATHS.start, element: <StartPage /> },
            { path: PATHS.login, element: <LoginPage /> },
            { path: PATHS.home, element: <HomePage /> },
            { path: PATHS.levels, element: <LevelsPage /> },
            { path: PATHS.progress, element: <ProgressPage /> },
            { path: PATHS.settings, element: <SettingsPage /> },
            { path: PATHS.play, element: <PlayPage /> },
            { path: PATHS.result, element: <ResultPage /> },
            // unknown address → start page
            { path: "*", element: <Navigate to={PATHS.welcome} replace /> },
        ],
    },
]);
