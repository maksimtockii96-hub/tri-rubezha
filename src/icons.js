// Значки способностей и рядов (24×24), нарисованы здесь же.
const F = {
  melee: '<path d="M4 3l9 9-2 2-9-9V3zM20 3l-9 9 2 2 9-9V3zM5 13l6 6-2 2-2-2-3 3-2-2 3-3-2-2zM19 13l-6 6 2 2 2-2 3 3 2-2-3-3 2-2z"/>',
  ranged: '<path d="M5 2c10 2 15 7 17 17l-3 1C17 11 13 7 4 5zM4 5l15 15" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 21l1-6 5 5zM6 16L16 6l2 2L8 18z"/>',
  siege: '<circle cx="6" cy="19" r="3"/><circle cx="18" cy="19" r="3"/><path d="M3 14h18v3H3zM10 14L18 3l3 2-7 9z"/><circle cx="18" cy="4.500" r="3.500"/>',
  hero: '<path d="M3 8l5 4 4-8 4 8 5-4-2 11H5zM5 20h14v2H5z"/>',
  spy: '<path d="M1 12C5 5 19 5 23 12 19 19 5 19 1 12zm11 5a5 5 0 1 0 0-10 5 5 0 0 0 0 10z" fill-rule="evenodd"/><circle cx="12" cy="12" r="2.600"/>',
  medic: '<path d="M12 21C2 14 2 8 5 5.500 8 3 11 5 12 7.500 13 5 16 3 19 5.500 22 8 22 14 12 21z"/>',
  bond: '<path d="M8 7a5 5 0 1 0 0 10 5 5 0 0 0 4-2 5 5 0 0 0 4 2 5 5 0 1 0-4-8 5 5 0 0 0-4-2zm0 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm8 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z" fill-rule="evenodd"/>',
  muster: '<circle cx="12" cy="6" r="3.500"/><circle cx="4.500" cy="9" r="2.700"/><circle cx="19.500" cy="9" r="2.700"/><path d="M6 21c0-7 2-10 6-10s6 3 6 10zM1 20c0-5 1-7 4-7-1 2-1 4-1 7zM23 20c0-5-1-7-4-7 1 2 1 4 1 7z"/>',
  morale: '<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>',
  horn: '<path d="M3 5c1 9 8 14 18 13v-5C15 14 9 11 7 4zM16 19l3 3 2-4z"/>',
  burnRow: '<path d="M12 23C5 23 3 18 5 13c1 2 2 2 3 2-2-6 2-9 4-14 1 5 7 8 7 14 0 5-3 8-7 8zm0-2c2 0 3-2 3-4 0-3-2-4-3-6-1 3-3 4-3 6 0 3 1 4 3 4z" fill-rule="evenodd"/>',
  agile: '<path d="M7 2l5 6H9v8h3l-5 6-5-6h3V8H2zM17 2l5 6h-3v8h3l-5 6-5-6h3V8h-3z"/>',
  avenger: '<path d="M5 22V2h2v2c5-3 8 3 14 0v10c-6 3-9-3-14 0v8z"/>',
  shifter: '<path d="M4 2l5 5h6l5-5 1 10-5 9h-8L3 12zm4 9l3 2-3 1zm8 0l-3 2 3 1zM10 17h4l-2 2z" fill-rule="evenodd"/>',
  decoy: '<path d="M12 2a5 5 0 0 1 5 5 5 5 0 0 1-4 5v2h8v3h-6l1 5H8l1-5H3v-3h8v-2a5 5 0 0 1 1-10z"/>',
  brew: '<path d="M9 2h6v2l-1 1v4l6 9c1 2 0 4-2 4H6c-2 0-3-2-2-4l6-9V5L9 4zM8 16h8l-3-5h-2z" fill-rule="evenodd"/>',
  frost: '<path d="M12 1v22M2.500 6.500l19 11M2.500 17.500l19-11M9 3l3 3 3-3M9 21l3-3 3 3M2 10l4-1-1-4M22 14l-4 1 1 4M2 14l4 1-1 4M22 10l-4-1 1-4" fill="none" stroke="currentColor" stroke-width="2"/>',
  fog: '<path d="M2 7c4-4 6 3 10 0s6 3 10 0M2 13c4-4 6 3 10 0s6 3 10 0M2 19c4-4 6 3 10 0s6 3 10 0" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  rain: '<path d="M6 12a4 4 0 0 1 0-8 6 6 0 0 1 11 0 4 4 0 0 1 1 8zM7 14l-2 7M12 14l-2 7M17 14l-2 7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  clear: '<circle cx="12" cy="12" r="5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M4 20l3-3M17 7l3-3" stroke="currentColor" stroke-width="2.400"/>',
  cards: '<path d="M3 5l10-3 1 3H9v13l-2 .500zM10 6h11v16H10z"/>',
  deck: '<path d="M5 2h12v3H8v13H5zM9 6h11v16H9z"/>',
  grave: '<path d="M5 22V9a7 7 0 0 1 14 0v13zm6-14v3H8v2h3v5h2v-5h3v-2h-3V8z" fill-rule="evenodd"/>',
  sound: '<path d="M3 9h4l6-5v16l-6-5H3zM16 8c3 2 3 6 0 8M18 5c5 4 5 10 0 14" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  mute: '<path d="M3 9h4l6-5v16l-6-5H3zM16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  chat: '<path d="M2 3h20v14H11l-6 5v-5H2z"/>',
  back: '<path d="M14 3L5 12l9 9 2-2-7-7 7-7z"/>',
  log: '<path d="M4 4h16v3H4zM4 10.500h16v3H4zM4 17h10v3H4z"/>',
  emblem: '<path d="M3 9l9-6 9 6M3 15l9-6 9 6M3 21l9-6 9 6" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round"/>',
};
F.burn = F.burnRow;
export function icon(name, cls = '') {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${F[name] || ''}</svg>`;
  return t.content.firstChild;
}
export const hasIcon = (n) => n in F;
