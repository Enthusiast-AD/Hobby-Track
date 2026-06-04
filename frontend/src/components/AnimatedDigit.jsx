import { motion } from "framer-motion";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function DigitColumn({ number }) {
  const height = 112; // match digit height

  return (
    <div
      className="relative overflow-hidden"
      style={{ height: `${height}px`, width: "0.7em" }}
    >
      <motion.div
        animate={{
          y: -number * height,
        }}
        transition={{
          type: "spring",
          stiffness: 140,
          damping: 20,
          mass: 0.8,
        }}
        className="flex flex-col items-center"
      >
        {DIGITS.map((digit) => (
          <div
            key={digit}
            className="flex h-[112px] items-center justify-center"
          >
            {digit}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

export default function AnimatedTimer({ time }) {
  const minutes = Math.floor(time / 60);
  const seconds = time % 60;

  const minuteTens = Math.floor(minutes / 10);
  const minuteOnes = minutes % 10;

  const secondTens = Math.floor(seconds / 10);
  const secondOnes = seconds % 10;

  return (
    <div className="flex items-center font-mono font-bold leading-none tracking-tighter text-[#002a20] dark:text-slate-100">
      <DigitColumn number={minuteTens} />
      <DigitColumn number={minuteOnes} />

      <span className="mx-2 opacity-50">:</span>

      <DigitColumn number={secondTens} />
      <DigitColumn number={secondOnes} />
    </div>
  );
}