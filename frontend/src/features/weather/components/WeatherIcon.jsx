function SymbolPath({ condition }) {
  if (/clear|sunny/i.test(condition))
    return (
      <>
        <circle cx="12" cy="12" r="5" />
        <path d="M12 1v6m0 12v6M4.22 4.22l4.24 4.24m5.08 5.08l4.24 4.24M1 12h6m12 0h6m-17.78 7.78l4.24-4.24m5.08-5.08l4.24-4.24" />
      </>
    );
  if (/fog/i.test(condition)) return <path d="M3 12h18M3 8h18M3 16h18" />;
  if (/storm|thunder/i.test(condition))
    return <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8Z" />;
  if (/snow/i.test(condition))
    return <path d="M12 2v20M2 12h20M6 6l12 12M18 6L6 18" />;
  return (
    <>
      <path d="M7 17.5A4.5 4.5 0 0 1 8 8.6a5.5 5.5 0 0 1 10.6 1.8A4 4 0 0 1 18 18H7.5" />
      {/rain/i.test(condition) && <path d="M9 19v3M12 19v3M15 19v3" />}
    </>
  );
}
export default function WeatherIcon({ condition }) {
  return (
    <svg
      className="weather-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <SymbolPath condition={condition} />
    </svg>
  );
}
