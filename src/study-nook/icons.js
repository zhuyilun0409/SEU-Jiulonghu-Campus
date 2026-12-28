const paths={
 home:'M3 20V9l9-6 9 6v11H3Zm3-7h12m-11 0v7m10-7v7M9 10l1-3h4l1 3z',
 sun:'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-5v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5',
 down:'M6 9l6 6 6-6',close:'M5 5l14 14M5 19 19 5',view:'M12 2 3 7v10l9 5 9-5V7l-9-5ZM3 7l9 5 9-5m-9 5v10',
 zoom:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 6 6M7 10h6m-3-3v6',
 camera:'M2 6h5l2-3h6l2 3h5v14H2Zm10 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
 undo:'M4 5v6h6m-6 0C7 4 20 4 20 14q0 5-6 6',redo:'M20 5v6h-6m6 0C17 4 4 4 4 14q0 5 6 6',
 box:'M3 8h18v13H3zm-1-5h20v5H2zm7 10h6',turn:'M3 3v6h6M3 9a9 9 0 1 1 0 6',
 grid:'M3 3h18v18H3ZM9 3v18m6-18v18M3 9h18M3 15h18',
 help:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3h.01',
 lock:'M5 10h14v11H5zm3 0V7a4 4 0 1 1 8 0v3m-4 4v3',
 check:'m5 12 4 4L19 6',pin:'M4 21l7-7m0-8 7-4 4 4-4 7v4L7 6h4Z'
};
export const icon=k=>`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
