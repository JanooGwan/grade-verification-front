const paths = {
  students: 'M15 21H4v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 3 .95 M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 11l2 2 4-5',
  'saved-verifications':
    'M9 5H6a2 2 0 0 0-2 2v13a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V7a2 2 0 0 0-2-2h-3 M9 3h6v4H9z M8 14l3 3 5-6',
  rules: 'M3 4h6l3 2 3-2h6v14h-6l-3 2-3-2H3z M12 6v14',
  university: 'M2 9l10-6 10 6H2z M5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
  operations: 'M3 3v17h18M8 15v-4m5 4V5m5 10V8',
  'active-jobs': 'M2 12h5l3-9 4 18 3-9h5',
  'rule-history': 'M3 5v5h5 M3.4 10a9 9 0 1 1 1 7 M12 7v5l3 2',
  assistant: 'M10 4c.8 6 2 7.2 8 8-6 .8-7.2 2-8 8-.8-6-2-7.2-8-8 6-.8 7.2-2 8-8z M19 2v6m-3-3h6 M19 17v4m-2-2h4',
  panel: 'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z M9 4v16',
  right: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  upload: 'M12 16V3m-5 5 5-5 5 5M3 14v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5',
  download: 'M12 3v12m-5-5 5 5 5-5M3 16v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3',
  sliders: 'M3 7h4m4 0h10M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  refresh: 'M3 10a9 9 0 0 1 15-5l3 3m0-5v5h-5 M21 14a9 9 0 0 1-15 5l-3-3m0 5v-5h5',
  close: 'M6 6l12 12M6 18 18 6',
  check: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M8 12l3 3 5-6',
};

export default function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
