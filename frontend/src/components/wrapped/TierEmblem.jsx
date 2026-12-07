export default function TierEmblem({ level = 1, size = 84, animate = true }) {
    const safeLevel = Math.max(1, Math.min(5, Number(level) || 1));

    const paletteMap = {
        1: { stroke: "#94a3b8", glow: "rgba(148,163,184,0.18)", core: "#1e293b" },
        2: { stroke: "#38bdf8", glow: "rgba(56,189,248,0.24)", core: "#0c4a6e" },
        3: { stroke: "#3b82f6", glow: "rgba(59,130,246,0.3)", core: "#1d4ed8" },
        4: { stroke: "#60a5fa", glow: "rgba(96,165,250,0.36)", core: "#2563eb" },
        5: { stroke: "#bfdbfe", glow: "rgba(191,219,254,0.45)", core: "#3b82f6" },
    };

    const { stroke, glow, core } = paletteMap[safeLevel];

    return (
        <div
            className={`relative inline-flex items-center justify-center shrink-0 ${
                animate ? "t-wrapped-emblem-reveal" : ""
            }`}
            style={{ width: size, height: size }}
            aria-hidden="true"
        >
            <div
                className="absolute inset-0 rounded-full blur-xl pointer-events-none"
                style={{ backgroundColor: glow }}
            />
            <svg
                width={size}
                height={size}
                viewBox="0 0 96 96"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="relative"
            >
                {/* Outer precision ring */}
                <circle
                    cx="48"
                    cy="48"
                    r="42"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="1.25"
                />
                <circle
                    cx="48"
                    cy="48"
                    r="36"
                    stroke={stroke}
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                    strokeDasharray={safeLevel >= 4 ? "none" : "4 4"}
                />

                {/* Tier-specific geometric architecture */}
                {safeLevel === 1 && (
                    <>
                        <polygon
                            points="48,22 70,48 48,74 26,48"
                            fill="#090f1e"
                            stroke={stroke}
                            strokeWidth="2"
                        />
                        <circle cx="48" cy="48" r="5" fill={stroke} />
                    </>
                )}

                {safeLevel === 2 && (
                    <>
                        <polygon
                            points="48,18 74,48 48,78 22,48"
                            fill="#090f1e"
                            stroke={stroke}
                            strokeWidth="1.8"
                        />
                        <path
                            d="M35 51L48 36L61 51"
                            stroke={stroke}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M35 60L48 45L61 60"
                            stroke={stroke}
                            strokeOpacity="0.65"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </>
                )}

                {safeLevel === 3 && (
                    <>
                        <polygon
                            points="48,16 76,34 76,62 48,80 20,62 20,34"
                            fill="#090f1e"
                            stroke={stroke}
                            strokeWidth="1.8"
                        />
                        <path
                            d="M34 55L48 31L62 55H34Z"
                            fill={core}
                            fillOpacity="0.35"
                            stroke={stroke}
                            strokeWidth="2"
                            strokeLinejoin="round"
                        />
                        <circle cx="48" cy="48" r="3.5" fill="#ffffff" />
                    </>
                )}

                {safeLevel === 4 && (
                    <>
                        <polygon
                            points="48,14 77,31 77,65 48,82 19,65 19,31"
                            fill="#090f1e"
                            stroke={stroke}
                            strokeWidth="2"
                        />
                        <polygon
                            points="48,24 68,36 68,60 48,72 28,60 28,36"
                            fill={core}
                            fillOpacity="0.28"
                            stroke={stroke}
                            strokeOpacity="0.8"
                            strokeWidth="1.5"
                        />
                        <path
                            d="M48 24V72M28 36L68 60M68 36L28 60"
                            stroke={stroke}
                            strokeOpacity="0.45"
                            strokeWidth="1.25"
                        />
                        <circle cx="48" cy="48" r="5" fill="#e0f2fe" />
                    </>
                )}

                {safeLevel === 5 && (
                    <>
                        <polygon
                            points="48,12 73,23 84,48 73,73 48,84 23,73 12,48 23,23"
                            fill="#090f1e"
                            stroke={stroke}
                            strokeWidth="2"
                        />
                        <polygon
                            points="48,20 66,30 76,48 66,66 48,76 30,66 20,48 30,30"
                            fill={core}
                            fillOpacity="0.32"
                            stroke={stroke}
                            strokeWidth="1.5"
                        />
                        <polygon
                            points="48,27 56,40 69,48 56,56 48,69 40,56 27,48 40,40"
                            fill="#dbeafe"
                            fillOpacity="0.22"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                        />
                        <circle cx="48" cy="48" r="4.5" fill="#ffffff" />
                    </>
                )}
            </svg>
        </div>
    );
}
