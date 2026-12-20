// Line icons for the signed-out site. All labels are provided by the surrounding text.
const drawings = {
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  up: <path d="M12 20V4m-6 6 6-6 6 6" />,
  play: <path d="M7 4.8v14.4L19 12Z" fill="currentColor" />,
  close: <path d="M5 5l14 14M19 5 5 19" />,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  voice: <path d="M2 10v4m4-8v12m4-16v20m4-15v10m4-12v14m4-9v4" />,
  shop: (
    <>
      <path d="M4 11v10h16V11M9 21v-6h6v6" />
      <path
        fill="var(--gold-light)"
        d="M5 3h14l3 6a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0Z"
      />
      <path d="m8.5 3-1.5 6m5-6v6m3.5-6L17 9" />
    </>
  ),
  loan: (
    <>
      <circle cx="14" cy="7" r="5.75" fill="var(--gold-light)" />
      <path
        strokeWidth="1.15"
        d="M12 4.3h4m-4 1.8h4m-4-1.8c3.6 0 3.6 3.4 0 3.4l3 2.5"
      />
      <path d="M2 14h3v7H2zm3 1c3-2 4-1.4 6-.1l2.7.1a1.6 1.6 0 0 1 0 3H10m5-1 4.5-2.4c2-1 3.3 1.3 1.7 2.5l-7.6 4.5c-1.8 1-5.6-1.5-8.6-1.5" />
    </>
  ),
  schemes: (
    <>
      <path fill="var(--gold-light)" d="M2 8v-1l10-5 10 5v1Z" />
      <path d="M5 11v6m4.6-6v6m4.8-6v6m4.6-6v6M4 19h16M2 22h20" />
    </>
  ),
  support: (
    <>
      <path d="M3 13v-2a9 9 0 0 1 18 0v5c0 4-3 5-7 5" />
      <path
        fill="var(--gold-light)"
        d="M3 11h3a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a2 2 0 0 1-2-2v-4a1 1 0 0 1 1-1Zm18 0h-3a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h2a2 2 0 0 0 2-2v-4a1 1 0 0 0-1-1Z"
      />
      <path strokeWidth="3" d="M12 21h1" />
    </>
  ),
  sprout: (
    <>
      <path d="M12 21c0-9 1-11 6-14M12 17l-6-6" />
      <path d="M14 11C11 5 17 3 22 2c0 6-2 10-8 9ZM11 15C11 8 6 8 2 7c0 6 4 10 9 8Z" />
    </>
  ),
  tool: (
    <path d="M21 5.8a6 6 0 0 1-7.6 7.8l-7.6 7.6a2.3 2.3 0 0 1-3.2-3.3l7.5-7.5A6 6 0 0 1 18 2.9l-4.3 4.3L17 10z" />
  ),
};
export default function LandingIcon({ name, className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {drawings[name]}
    </svg>
  );
}
