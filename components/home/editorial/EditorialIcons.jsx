const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

export function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" strokeWidth="1.6" {...stroke}>
      <circle cx="8" cy="8" r="5" />
      <path d="m12 12 3 3" />
    </svg>
  );
}

export function GlobeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" strokeWidth="1.4" {...stroke}>
      <circle cx="8" cy="8" r="6.2" />
      <path d="M1.8 8h12.4M8 1.8c-2.2 2-2.2 10.4 0 12.4M8 1.8c2.2 2 2.2 10.4 0 12.4" />
    </svg>
  );
}

export function CaretIcon({ up = false }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" strokeWidth="1.6" {...stroke}>
      <path d={up ? "M2.5 7.5 6 4l3.5 3.5" : "M2.5 4.5 6 8l3.5-3.5"} />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" strokeWidth="1.8" {...stroke}>
      <path d="m2.5 7.5 3 3 6-7" />
    </svg>
  );
}

export function ExternalIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" strokeWidth="1.6" {...stroke}>
      <path d="M5 2.5H2.5v9h9V9M8 2.5h3.5V6M11.5 2.5 6.5 7.5" />
    </svg>
  );
}

export function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" strokeWidth="2" {...stroke}>
      <path d="M4 8h16M4 16h16" />
    </svg>
  );
}

export function PauseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <rect x="2" y="1" width="3.5" height="12" fill="currentColor" />
      <rect x="8.5" y="1" width="3.5" height="12" fill="currentColor" />
    </svg>
  );
}

export function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M3 1.5v11l9-5.5z" fill="currentColor" />
    </svg>
  );
}

export function ChevronIcon({ direction = "right" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" strokeWidth="1.8" {...stroke}>
      <path d={direction === "left" ? "M10 3 5 8l5 5" : "m6 3 5 5-5 5"} />
    </svg>
  );
}
