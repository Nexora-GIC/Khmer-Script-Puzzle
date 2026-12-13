import {
    PictureChoiceScreen,
    type PictureChoiceScreenProps,
} from "./PictureChoiceScreen";

export type MatchScreenProps = PictureChoiceScreenProps;

/** "Listen and choose" game: hear a word, tap the matching picture. */
export function MatchScreen(props: MatchScreenProps) {
    return <PictureChoiceScreen {...props} />;
}
