export function FolioMark() {
  return (
    <svg className="folio-mark" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M3 4h19l-1.4 4H3zm0 7h14l-1.4 4H3zm0 7h6l-1.4 4H3z" />
    </svg>
  );
}
export function OverviewIcon({ path }: { path: string }) {
  const shapes: Record<string, string> = {
    '/dashboard': 'm3 10 9-7 9 7v11h-7v-7h-4v7H3z',
    '/holdings': 'M11 3a9 9 0 1 0 10 10h-10z M14 2v8h8a9 9 0 0 0-8-8',
    '/transactions': 'M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4',
    '/markets': 'M3 21h18M5 17v-5m7 5V5m7 12V9',
    '/performance': 'M3 20h18M4 16l5-5 4 3 7-10m-5 0h5v5',
    '/analytics': 'M4 21V11h4v10m3 0V3h4v18m3 0V7h4v14',
    '/tax': 'M5 3h14v18l-3-2-4 2-4-2-3 2zM8 8h8M8 12h6',
    '/watchlist': 'm12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    '/goals': 'M5 22V3m0 1c5-4 9 4 15 0v11c-6 4-10-4-15 0',
    '/news': 'M4 3h16v18H4zM8 7h8M8 11h8M8 15h3M8 18h8',
    '/assistant': 'M4 4h16v13H9l-5 4zM8 9h8M8 13h5',
    '/alerts': 'M6 9a6 6 0 0 1 12 0v6l3 3H3l3-3zM9 21h6',
    '/settings':
      'M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  };
  return (
    <svg
      className="overview-nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={shapes[path] ?? shapes['/holdings']} />
    </svg>
  );
}
