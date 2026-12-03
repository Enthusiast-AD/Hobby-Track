import React from 'react';

export function CommitMark({ size = 28, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#060B16" />
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="7.25"
        stroke="rgba(147,197,253,0.28)"
        strokeWidth="1.5"
      />
      <path
        d="M16 7V12.2M16 19.8V25"
        stroke="#60A5FA"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle
        cx="16"
        cy="16"
        r="3.8"
        fill="#3B82F6"
        stroke="#EFF6FF"
        strokeWidth="2"
      />
      <circle cx="16" cy="7" r="1.65" fill="#93C5FD" />
      <circle cx="16" cy="25" r="1.65" fill="#93C5FD" />
    </svg>
  );
}

export default function CommitLogo({
  size = 28,
  showWordmark = true,
  lightText = true,
  className = '',
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <CommitMark size={size} />
      {showWordmark && (
        <span
          className={`font-heading text-[17px] font-semibold tracking-[-0.025em] ${
            lightText ? 'text-white' : 'text-[#090d16]'
          }`}
        >
          Commit
        </span>
      )}
    </span>
  );
}
