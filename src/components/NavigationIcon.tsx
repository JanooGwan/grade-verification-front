const paths = {
  students: 'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M15 10l2.2 2.2L22 7',
  'saved-verifications': 'M4 3h16v18H4z M8 8h8 M8 12h3 M8 16h3 M14 15l1.5 1.5L18 13',
  rules: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  university: 'M2 9l10-6 10 6H2z M5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
  operations: 'M20 6c0 4-16 4-16 0s16-4 16 0v12c0 4-16 4-16 0V6 M4 12c0 4 16 4 16 0',
  'active-jobs': 'M2 12h5l3-8 4 16 3-8h5',
  'rule-history': 'M3 5v5h5 M3 10a9 9 0 1 1 1 7 M12 7v5l4 2',
  assistant: 'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9z M19 2v6m-3-3h6',
};

export default function NavigationIcon({ page }: { page: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[page]} />
    </svg>
  );
}
