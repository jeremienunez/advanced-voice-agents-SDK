const paths = {
  agents: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8", "M4.5 20.5a7.5 7.5 0 0 1 15 0"],
  build: ["M12 3.5l8.5 4.5-8.5 4.5L3.5 8z", "M3.5 12.2l8.5 4.5 8.5-4.5", "M3.5 16.2l8.5 4.3 8.5-4.3"],
  call: ["M4 10v4", "M8 6.5v11", "M12 3.5v17", "M16 7.5v9", "M20 10v4"],
  setup: ["M4 6.5l1.6 1.6L8.5 5", "M12 6.5h8", "M4 16.5l1.6 1.6 2.9-3.1", "M12 16.5h8"],
  search: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14", "M20 20l-4-4"],
  sun: ["M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8", "M12 2.5v2", "M12 19.5v2", "M2.5 12h2", "M19.5 12h2", "M5.3 5.3l1.4 1.4", "M17.3 17.3l1.4 1.4", "M18.7 5.3l-1.4 1.4", "M6.7 17.3l-1.4 1.4"],
  moon: ["M20 14.5A8.3 8.3 0 0 1 9.5 4a8.3 8.3 0 1 0 10.5 10.5"],
  mic: ["M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3", "M5.5 11a6.5 6.5 0 0 0 13 0", "M12 17.5V21"],
  micOff: ["M4 4l16 16", "M15 11V6a3 3 0 0 0-5.7-1.3", "M9 9v2a3 3 0 0 0 4.5 2.6", "M5.5 11a6.5 6.5 0 0 0 10.3 5.3", "M18.5 11a6.5 6.5 0 0 1-.6 2.7", "M12 17.5V21"],
  hangUp: ["M3.2 14.8c-.9-1-.9-2.6.2-3.5a13.5 13.5 0 0 1 17.2 0c1.1.9 1.1 2.5.2 3.5l-.8.9c-.5.5-1.3.6-1.9.2l-2-1.3c-.5-.3-.8-.9-.7-1.5l.1-1.3a10.7 10.7 0 0 0-7 0l.1 1.3c.1.6-.2 1.2-.7 1.5l-2 1.3c-.6.4-1.4.3-1.9-.2z"],
  tool: ["M14.5 6.5a4 4 0 0 0 5 5L12 19a2.5 2.5 0 0 1-3.5-3.5l7.5-7.5", "M14.5 6.5L17 4a4.5 4.5 0 0 0-6 6"],
  chevron: ["M9 5.5l6.5 6.5L9 18.5"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  check: ["M5 12.5l4.5 4.5L19.5 7"],
  alert: ["M12 4L2.8 19.5h18.4z", "M12 10v4.5", "M12 17v.1"],
  info: ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17", "M12 11.5v5", "M12 7.9v.1"],
  plus: ["M12 5v14", "M5 12h14"],
  refresh: ["M19.5 12a7.5 7.5 0 1 1-2.2-5.3", "M19.5 3.5v4.2h-4.2"],
  sliders: ["M4 7h16", "M4 12h16", "M4 17h16", "M8 5v4", "M16 10v4", "M10 15v4"],
  activity: ["M3 12h4l3-8 4 16 3-8h4"],
  upload: ["M12 15.5V4", "M7.5 8.5L12 4l4.5 4.5", "M4.5 15v4.5h15V15"],
  document: ["M6 3h8l4 4v14H6z", "M14 3v4h4"],
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      className="icon"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.75"
      style={size ? { width: size, height: size } : undefined}
      viewBox="0 0 24 24"
    >
      {paths[name].map((d) => <path d={d} key={d} />)}
    </svg>
  );
}
