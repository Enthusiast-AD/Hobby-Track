const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const DIGIT_HEIGHT = 64;

function DigitColumn({ number }) {
    return (
        <div
            className="relative overflow-hidden"
            style={{ height: `${DIGIT_HEIGHT}px`, width: "0.64em" }}
        >
            <div
                style={{
                    transform: `translateY(${-number * DIGIT_HEIGHT}px)`,
                    transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="flex flex-col items-center will-change-transform"
            >
                {DIGITS.map((digit) => (
                    <div
                        key={digit}
                        style={{ height: `${DIGIT_HEIGHT}px` }}
                        className="flex items-center justify-center"
                    >
                        {digit}
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function AnimatedTimer({ time }) {
    const safe = Math.max(0, Math.floor(time));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;

    return (
        <div className="flex items-center font-mono font-semibold text-[46px] sm:text-[52px] leading-none tracking-tight text-white tabular-nums">
            <DigitColumn number={Math.floor(minutes / 10)} />
            <DigitColumn number={minutes % 10} />
            <span className="mx-1 text-blue-300/75">:</span>
            <DigitColumn number={Math.floor(seconds / 10)} />
            <DigitColumn number={seconds % 10} />
        </div>
    );
}
