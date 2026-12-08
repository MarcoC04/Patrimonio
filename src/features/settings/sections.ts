/** Voci dell'elenco delle Impostazioni: ognuna apre la propria schermata (`/impostazioni/<path>`). */
export const SETTINGS_SECTIONS = [
  { path: 'collegamento', key: 'connection' },
  { path: 'conti', key: 'accounts' },
  { path: 'categorie', key: 'categories' },
  { path: 'aspetto', key: 'appearance' },
  { path: 'sicurezza', key: 'pin' },
  { path: 'esporta', key: 'export' },
  { path: 'info', key: 'about' },
] as const;

export type SettingsSectionKey = (typeof SETTINGS_SECTIONS)[number]['key'];
