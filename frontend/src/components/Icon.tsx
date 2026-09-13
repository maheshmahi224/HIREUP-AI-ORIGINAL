import React from 'react';
export type IconName = 'home' | 'file' | 'sparkles' | 'grid' | 'user' | 'help' | 'arrow' | 'plus' | 'search' | 'check' | 'logout' | 'menu' | 'close' | 'copy' | 'trash' | 'target' | 'download';
const paths: Record<IconName, React.ReactNode> = {
home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" /></>,
file: <><path d="M14 3H5v18h14V8Z" /><path d="M14 3v5h5M8 12h8M8 16h6" /></>,
sparkles: <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z" /><path d="M20 2v4M18 4h4" /></>,
grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
user: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>,
help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4M12 17h.01" /></>,
arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
plus: <path d="M12 5v14M5 12h14" />,
search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
check: <path d="m5 12 4 4L19 6" />,
logout: <><path d="M10 4H4v16h6M9 12h12m-4-4 4 4-4 4" /></>,
menu: <path d="M4 6h16M4 12h16M4 18h16" />,
close: <path d="m6 6 12 12M6 18 18 6" />,
copy: <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V3H3v13h5" /></>,
trash: <><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" /></>,
target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
download: <path d="M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6" />,
};
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
