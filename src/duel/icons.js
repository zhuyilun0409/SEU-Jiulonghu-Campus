// Small line drawings for the six schools and their common moves.
const paths={
  volt:'M22 2 7 20h10l-4 14 16-20H19z M26 5l-2 4M10 29l2-5',
  ember:'M17 3c1 9-10 10-10 20a11 11 0 0 0 22 0c0-7-3-10-5-12 0 3-1 5-3 6 2-5 0-10-4-14ZM18 32c-5-1-6-5-3-9l3-4c0 4 5 5 4 9q-1 3-4 4',
  frost:'M18 2v32M4 10l28 16M4 26l28-16M14 5l4 4 4-4m-8 26 4-4 4 4M5 15l5-2-1-5m22 13-5 2 1 5M9 28l1-5-5-2m22-13-1 5 5 2',
  veil:'M22 3C8 3 1 18 10 28c7 8 19 5 23-5C19 29 11 12 22 3ZM27 6l1.6 4.6L33 12l-4.4 1.4L27 18l-1.6-4.6L21 12l4.4-1.4Z',
  tide:'M10 21a9 9 0 1 1 4 5M3 26C1 17 29 3 33 10S10 33 3 26Zm14-7a2 2 0 1 1 2-2',
  flare:'M17 2l4 12 13-3-9 10 7 10-12-5-8 8 1-11L2 19l11-3zM7 5l4 6m14-4 3-4M7 27l-4 4',
  basic:'M13 32C9 28 7 23 4 19c-1-3 2-4 4-2l4 4L9 8c0-3 4-4 5-1l2 8-1-10c0-3 4-3 4 0l1 10 1-9c1-3 4-3 4 0v11l2-6c2-3 5-2 4 1l-3 12c-1 4-3 6-5 8zm7-13-3 4 3 4 3-4z',
  dodge:'M3 11h8M1 18h9M3 25h8M14 8l9 10-9 10m9-20 9 10-9 10',
  bind:'M10 4H4v7M26 4h6v7M4 25v7h6m22-7v7h-6M18 8l10 10-10 10L8 18zM18 14v8m-4-4h8',
  damage:'M4 32l8-8M8 19l9 9M11 21 27 5l5-1-1 6-16 16M5 10l2-4 2 4 4 2-4 2m18 12 1 3 4 1-4 1-1 3',
  swords:'M4 4l5 1 17 17-4 4L5 9zM19 29l10-10m-5 5 8 8M4 32l12-12M20 13 28 5l4-1-1 5-8 8M7 19l10 10'
};
export const icon=id=>'<svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[id]+'"/></svg>';
