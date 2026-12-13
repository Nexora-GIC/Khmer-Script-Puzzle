import "./game.css";

/** Soft cream cloud (from the Figma export). Position it with CSS. */
export function Cloud({ className }: { className?: string }) {
    return (
        <svg
            className={`cloud ${className ?? ""}`}
            viewBox="16 12 80 40"
            aria-hidden="true"
        >
            <path
                d="M33.6 45.6001H78.4C84.1693 45.4622 88.8895 40.9631 89.3036 35.207C89.7177 29.4508 85.6902 24.3224 80 23.3601C79.3397 16.9939 74.5567 11.8276 68.2601 10.6794C61.9636 9.53119 55.6649 12.6767 52.8 18.4001C49.1262 15.4273 44.1133 14.7206 39.7608 16.562C35.4084 18.4034 32.4247 22.4933 32 27.2001C27.9887 28.7259 25.4774 32.7289 25.8492 37.0045C26.221 41.2801 29.3855 44.7895 33.6 45.6001Z"
                fill="#FFF9EF"
                stroke="#26332D"
                strokeWidth="2"
                strokeLinejoin="round"
            />
        </svg>
    );
}

/** Two rolling hills along the bottom edge. */
export function Hills() {
    return (
        <svg
            className="hills"
            viewBox="0 725 390 160"
            preserveAspectRatio="none"
            aria-hidden="true"
        >
            <path
                d="M-10 764.758C60 733.095 133.333 728.379 210 750.611C286.667 772.842 350 768.463 400 737.474V889.053H-10V764.758Z"
                fill="#B2D99C"
                stroke="#26332D"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
            />
            <path
                d="M-10 805.179C83.3333 778.232 173.333 775.537 260 797.095C346.667 818.653 393.333 814.611 400 784.969V889.053H-10V805.179Z"
                fill="#9ECA85"
                stroke="#26332D"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
            />
        </svg>
    );
}
