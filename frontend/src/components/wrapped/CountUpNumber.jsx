import { useEffect, useRef, useState } from "react";

export default function CountUpNumber({
    value = 0,
    duration = 900,
    decimals = 0,
    suffix = "",
    prefix = "",
    onTick = null,
    className = "",
}) {
    const target = Number(value) || 0;
    const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const [display, setDisplay] = useState(() => (reducedMotion ? target : 0));
    const tickRef = useRef(onTick);

    useEffect(() => {
        tickRef.current = onTick;
    }, [onTick]);

    useEffect(() => {
        if (reducedMotion || target === 0) {
            const id = requestAnimationFrame(() => setDisplay(target));
            return () => cancelAnimationFrame(id);
        }

        let rafId = 0;
        const start = performance.now();
        let lastInt = -1;

        const frame = (now) => {
            const elapsed = now - start;
            const progress = Math.min(1, elapsed / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = target * eased;

            setDisplay(current);

            const stepCheck = Math.floor(current);
            if (stepCheck !== lastInt && progress < 0.98) {
                lastInt = stepCheck;
                tickRef.current?.();
            }

            if (progress < 1) {
                rafId = requestAnimationFrame(frame);
            } else {
                setDisplay(target);
            }
        };

        rafId = requestAnimationFrame(frame);
        return () => cancelAnimationFrame(rafId);
    }, [target, duration, reducedMotion]);

    const formatted =
        decimals > 0
            ? display.toFixed(decimals)
            : Math.round(display).toLocaleString("en-US");

    return (
        <span className={`tabular-nums ${className}`}>
            {prefix}
            {formatted}
            {suffix}
        </span>
    );
}
