import { useId } from "react";

export default function SamarthMicrophone() {
  const gold = useId();
  return (
    <svg className="ask-microphone" viewBox="0 0 86 94" aria-hidden="true">
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="#fff2bc" />
          <stop offset=".5" stopColor="var(--gold-light)" />
          <stop offset="1" stopColor="var(--gold)" />
        </linearGradient>
      </defs>
      <rect fill={`url(#${gold})`} x="24" y="3" width="38" height="56" rx="19" />
      <g fill="#153e32">
        <path d="M43 37C42 26 49 23 56 21c0 8-3 15-13 16Z" />
        <path d="M42 43c-9 0-12-6-12-13 8 1 13 5 12 13Z" />
        <path d="M43 51c-2-12-2-17 7-24-5 7-7 12-5 24Z" />
      </g>
      <path
        d="M13 39a30 30 0 0 0 60 0M43 69v18m-15 0h30"
        fill="none"
        stroke={`url(#${gold})`}
        strokeWidth="5.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
