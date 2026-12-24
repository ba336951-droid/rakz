const I = (d) => function Icon({ className = 'w-5 h-5', ...p }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" {...p}>{d.map((x, i) => <path key={i} d={x} />)}</svg>;
};
export const Bag = I(['M6 7h12l1 13H5L6 7z', 'M9 7a3 3 0 0 1 6 0']);
export const Search = I(['M21 21l-4.3-4.3', 'M4 11a7 7 0 1 0 14 0a7 7 0 1 0 -14 0']);
export const X = I(['M6 6l12 12', 'M18 6L6 18']);
export const Menu = I(['M4 7h16', 'M4 12h16', 'M4 17h16']);
export const Truck = I(['M3 6h11v10H3z', 'M14 9h4l3 3v4h-7', 'M6 17.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0', 'M16 17.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0']);
export const Shield = I(['M12 3l8 3v6c0 4.5-3.2 8-8 9c-4.8-1-8-4.5-8-9V6l8-3z', 'M9 12l2 2l4-4']);
export const Refresh = I(['M4 12a8 8 0 0 1 14-5.3L20 9', 'M20 4v5h-5', 'M20 12a8 8 0 0 1 -14 5.3L4 15', 'M4 20v-5h5']);
export const Card = I(['M3 6h18v12H3z', 'M3 10h18', 'M7 15h3']);
export const Check = I(['M5 12.5l4.5 4.5L19 7.5']);
export const Plus = I(['M12 5v14', 'M5 12h14']);
export const Minus = I(['M5 12h14']);
export const Trash = I(['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13']);
export const Chevron = I(['M15 6l-6 6l6 6']);
export const Tag = I(['M3 12V4h8l10 10l-8 8L3 12z', 'M7.5 8h.01']);
export const Clock = I(['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M12 7v5l3 2']);
export const User = I(['M8 8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0', 'M4 20c0-3.6 3.6-6 8-6s8 2.4 8 6']);
export const Pin = I(['M12 21s7-6.2 7-11a7 7 0 1 0 -14 0c0 4.8 7 11 7 11z', 'M9.5 10a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0']);
export function Star({ className = 'w-4 h-4', on = true }) {
  return <svg viewBox="0 0 24 24" className={className} fill={on ? '#f59e0b' : '#e2e8f0'} aria-hidden="true"><path d="M12 2.5l2.9 6l6.6.9l-4.8 4.6l1.2 6.5L12 17.4l-5.9 3.1l1.2-6.5L2.5 9.4l6.6-.9z" /></svg>;
}
export function Whats({ className = 'w-6 h-6' }) {
  return <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0 -8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.2 1.2-1.7 1.200c-.4.1-1 .1-1.6-.100c-.4-.1-.9-.3-1.5-.600c-2.6-1.1-4.3-3.7-4.4-3.900c-.1-.2-1-1.4-1-2.600s.6-1.8.9-2.100c.2-.2.5-.3.7-.300h.5c.2 0 .4 0 .6.500l.8 2c.1.2.1.3 0 .500l-.3.400l-.4.400c-.1.1-.2.3-.1.500c.1.2.6 1 1.3 1.600c.9.8 1.6 1 1.8 1.100c.2.1.4.1.5-.100l.7-.800c.2-.2.3-.2.5-.100l1.9.9c.2.1.4.2.4.300c.1.1.1.5-.1 1.100z" /></svg>;
}
