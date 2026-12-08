import type { CategorizationRule, Category } from '../data/schema';
import { normalizeDescription } from './dedupe';
import { uuidv7 } from './uuid7';

/**
 * Regole iniziali di categorizzazione: esercenti e parole comuni in Italia. Sono un punto di
 * partenza, modificabili e disattivabili. Hanno priorità da 1000 in su, così le regole create
 * dall'utente (che partono da 1) vincono sempre. Il testo si confronta senza accenti né maiuscole
 * ("contiene"): si usano solo parole abbastanza distintive da non scattare per caso.
 * L'ordine conta: le voci più specifiche stanno prima (es. "amazon prime" prima di "amazon").
 */
interface Seed {
  category: string;
  kind: Category['kind'];
  patterns: readonly string[];
}

const SEEDS: readonly Seed[] = [
  // — Entrate —
  { category: 'Stipendio', kind: 'income', patterns: ['stipendio', 'emolumenti', 'salary'] },
  {
    category: 'Interessi e dividendi',
    kind: 'income',
    patterns: ['interessi', 'interest payment', 'dividendo', 'dividend'],
  },
  { category: 'Rimborsi', kind: 'income', patterns: ['rimborso', 'refund', 'storno'] },

  // — Abbonamenti (prima di Shopping/Svago: "amazon prime" non è "amazon") —
  {
    category: 'Abbonamenti',
    kind: 'expense',
    patterns: [
      'netflix',
      'spotify',
      'disney plus',
      'disneyplus',
      'amazon prime',
      'prime video',
      'youtube premium',
      'apple com bill',
      'icloud',
      'dazn',
      'google one',
      'openai',
      'chatgpt',
      'microsoft 365',
      'adobe',
      'now tv',
      'sky italia',
      'audible',
    ],
  },

  // — Cibo —
  {
    category: 'Ristoranti',
    kind: 'expense',
    patterns: [
      'uber eats',
      'ubereats',
      'deliveroo',
      'glovo',
      'just eat',
      'justeat',
      'mcdonald',
      'burger king',
      'kfc',
      'starbucks',
      'pizzeria',
      'ristorante',
      'trattoria',
      'osteria',
      'sushi',
      'paninoteca',
      'gelateria',
      'pasticceria',
      'caffe',
    ],
  },
  {
    category: 'Alimentari',
    kind: 'expense',
    patterns: [
      'esselunga',
      'conad',
      'carrefour',
      'lidl',
      'eurospin',
      'aldi ',
      'penny market',
      'naturasi',
      'supermercato',
      'despar',
      'famila',
      'tigros',
      'bennet',
      'pam panorama',
      'iper ',
      'macelleria',
      'panificio',
      'ortofrutta',
      'coop ',
    ],
  },

  // — Trasporti —
  {
    category: 'Trasporti',
    kind: 'expense',
    patterns: [
      'trenitalia',
      'italo treno',
      'italo spa',
      'atm milano',
      'atac ',
      'flixbus',
      'ryanair',
      'easyjet',
      'wizz air',
      'telepass',
      'autostrade',
      'enilive',
      'q8 ',
      'tamoil',
      'benzina',
      'carburante',
      'parcheggio',
      'uber ',
      'bolt ',
      'taxi',
      'freenow',
    ],
  },

  // — Casa e utenze —
  {
    category: 'Casa',
    kind: 'expense',
    patterns: [
      'enel energia',
      'edison',
      'a2a energia',
      'iren ',
      'hera comm',
      'vodafone',
      'wind tre',
      'windtre',
      'iliad',
      'fastweb',
      'tim spa',
      'ikea',
      'leroy merlin',
      'bricoman',
      'affitto',
      'condominio',
      'canone locazione',
    ],
  },

  // — Salute —
  {
    category: 'Salute',
    kind: 'expense',
    patterns: [
      'farmacia',
      'parafarmacia',
      'ospedale',
      'dentista',
      'studio medico',
      'laboratorio analisi',
      'poliambulatorio',
      'ottica',
    ],
  },

  // — Svago —
  {
    category: 'Svago',
    kind: 'expense',
    patterns: [
      'cinema',
      'ticketone',
      'teatro',
      'museo',
      'steam',
      'playstation',
      'nintendo',
      'twitch',
      'booking com',
      'airbnb',
      'palestra',
    ],
  },

  // — Abbigliamento e shopping —
  {
    category: 'Abbigliamento',
    kind: 'expense',
    patterns: ['zara ', 'h m hennes', 'uniqlo', 'bershka', 'pull bear', 'decathlon', 'primark'],
  },
  {
    category: 'Shopping',
    kind: 'expense',
    patterns: [
      'amazon',
      'alipay',
      'aliexpress',
      'temu',
      'shein',
      'zalando',
      'ebay',
      'mediaworld',
      'unieuro',
      'apple store',
      'etsy',
    ],
  },

  // — Tasse —
  {
    category: 'Tasse',
    kind: 'expense',
    patterns: ['agenzia delle entrate', 'f24', 'imposta', 'bollo auto', 'tari ', 'imu '],
  },
];

/**
 * Regole iniziali dei giroconti tra i propri conti (es. bonifico dal conto corrente al deposito
 * Trade Republic). Hanno un numero di priorità più basso delle altre iniziali: "Trade Republic"
 * deve battere "Alimentari" o "Shopping". Modificabili come tutte le regole.
 */
const TRANSFER_PATTERNS = [
  'trade republic',
  'traderepublic',
  'giroconto',
  'giro conto',
  'trasferimento tra conti',
  'trasferimento a conto',
];

export const TRANSFER_RULE_PRIORITY_START = 950;

export function buildTransferRules(
  categories: readonly Category[],
  now: Date = new Date(),
  newId: () => string = () => uuidv7(now.getTime()),
): CategorizationRule[] {
  const category = categories.find((c) => c.kind === 'transfer');
  if (!category) return [];
  const timestamp = now.toISOString();
  return TRANSFER_PATTERNS.map((pattern, index) => ({
    id: newId(),
    created_at: timestamp,
    updated_at: timestamp,
    deleted: false,
    priority: TRANSFER_RULE_PRIORITY_START + index,
    field: 'description' as const,
    match_type: 'contains' as const,
    pattern,
    category_id: category.id,
    account_id: null,
    amount_min_minor: null,
    amount_max_minor: null,
    source: 'default' as const,
    hit_count: 0,
    is_enabled: true,
  }));
}

/**
 * Secondo gruppo di regole iniziali, aggiunto una sola volta anche ai fogli che avevano già il
 * primo (`_meta default_rules_v2_seeded`). Parte da 2000: le regole del primo gruppo (da 1000) e
 * quelle dell'utente vincono sempre, quindi qui valgono solo parole che nessuna altra riconosce.
 */
export const EXTRA_RULE_PRIORITY_START = 2000;

/**
 * Voci che devono battere una regola del primo gruppo: "coop voce" (operatore telefonico) contiene
 * "coop", che il primo gruppo manda in Alimentari. Stanno sotto 950 (giroconti) e sopra alle
 * regole create dall'utente, che partono da 1.
 */
export const EXTRA_EARLY_PRIORITY_START = 900;

interface ExtraSeed extends Seed {
  /** Priorità prima delle regole del primo gruppo, per battere una regola più generica. */
  early?: boolean;
}

const EXTRA_SEEDS: readonly ExtraSeed[] = [
  { category: 'Abbonamenti', kind: 'expense', patterns: ['coop voce'], early: true },
  // Incassi di venditori online, contati come reddito. Una spesa con "ebay" resta Shopping:
  // le regole si scelgono in base al segno dell'importo.
  { category: 'Stipendio', kind: 'income', patterns: ['stripe', 'ebay'] },
  {
    category: 'Abbonamenti',
    kind: 'expense',
    patterns: [
      'shopify',
      'claude',
      'google',
      'gemini',
      'coopvoce',
      'verymobile',
      'very mobile',
      'eldorado',
      'g2a',
    ],
  },
  // "facebk" è come molte banche abbreviano il nome nelle spese pubblicitarie.
  { category: 'Ads', kind: 'expense', patterns: ['facebook', 'facebk'] },
  // Parola intera: "tax" non deve scattare per "taxi" o "syntax".
  { category: 'Tasse', kind: 'expense', patterns: ['tax '] },
];

/** Categorie che il secondo gruppo richiede e che l'utente potrebbe non avere ancora. */
const EXTRA_CATEGORIES: readonly { name: string; kind: Category['kind'] }[] = [
  { name: 'Ads', kind: 'expense' },
];

export interface ExtraRules {
  categories: Category[];
  rules: CategorizationRule[];
}

/**
 * Categorie e regole del secondo gruppo. Si creano solo le categorie mancanti (stesso nome e
 * tipo, senza badare a maiuscole) e si saltano le regole il cui testo esiste già per lo stesso
 * tipo di movimento: niente doppioni e nessuna modifica a ciò che l'utente ha già.
 */
export function buildExtraRules(
  categories: readonly Category[],
  existingRules: readonly CategorizationRule[],
  now: Date = new Date(),
  newId: () => string = () => uuidv7(now.getTime()),
): ExtraRules {
  const timestamp = now.toISOString();
  const sameName = (c: Category, name: string, kind: Category['kind']) =>
    c.kind === kind && normalizeDescription(c.name) === normalizeDescription(name);

  const created: Category[] = EXTRA_CATEGORIES.filter(
    ({ name, kind }) => !categories.some((c) => sameName(c, name, kind)),
  ).map(({ name, kind }) => ({
    id: newId(),
    created_at: timestamp,
    updated_at: timestamp,
    deleted: false,
    name,
    parent_id: null,
    kind,
    color: '',
    icon: '',
  }));
  const all = [...categories, ...created];

  const kindOf = new Map(all.map((c) => [c.id, c.kind] as const));
  // Le regole a parola intera sono salvate come `\bparola\b`: per il confronto si toglie la cornice.
  const plain = (pattern: string) => normalizeDescription(pattern.replace(/^\\b(.*)\\b$/, '$1'));
  const taken = new Set(
    existingRules.map((r) => `${kindOf.get(r.category_id)}|${plain(r.pattern)}`),
  );

  const rules: CategorizationRule[] = [];
  let priority = EXTRA_RULE_PRIORITY_START;
  let earlyPriority = EXTRA_EARLY_PRIORITY_START;
  for (const seed of EXTRA_SEEDS) {
    const category = all.find((c) => sameName(c, seed.category, seed.kind));
    for (const pattern of seed.patterns) {
      const key = `${seed.kind}|${normalizeDescription(pattern)}`;
      const current = seed.early ? earlyPriority++ : priority++;
      if (!category || taken.has(key)) continue;
      taken.add(key);
      rules.push({
        id: newId(),
        created_at: timestamp,
        updated_at: timestamp,
        deleted: false,
        priority: current,
        field: 'description',
        match_type: pattern.endsWith(' ') ? 'regex' : 'contains',
        pattern: pattern.endsWith(' ') ? `\\b${pattern.trim()}\\b` : pattern,
        category_id: category.id,
        account_id: null,
        amount_min_minor: null,
        amount_max_minor: null,
        source: 'default',
        hit_count: 0,
        is_enabled: true,
      });
    }
  }
  return { categories: created, rules };
}

/** Priorità di partenza delle regole iniziali: sopra a qualunque regola creata dall'utente. */
export const DEFAULT_RULE_PRIORITY_START = 1000;

/**
 * Regole iniziali per le categorie esistenti (per nome e tipo). Le voci la cui categoria non
 * esiste più si saltano: non si inventano categorie.
 */
export function buildDefaultRules(
  categories: readonly Category[],
  now: Date = new Date(),
  newId: () => string = () => uuidv7(now.getTime()),
): CategorizationRule[] {
  const timestamp = now.toISOString();
  const rules: CategorizationRule[] = [];
  let priority = DEFAULT_RULE_PRIORITY_START;
  for (const seed of SEEDS) {
    const category = categories.find(
      (c) =>
        c.kind === seed.kind &&
        normalizeDescription(c.name) === normalizeDescription(seed.category),
    );
    for (const pattern of seed.patterns) {
      if (!category) {
        priority++;
        continue;
      }
      rules.push({
        id: newId(),
        created_at: timestamp,
        updated_at: timestamp,
        deleted: false,
        priority: priority++,
        field: 'description',
        // Spazio finale = "parola intera" ("zara " non deve scattare per "Zaragoza").
        match_type: pattern.endsWith(' ') ? 'regex' : 'contains',
        pattern: pattern.endsWith(' ') ? `\\b${pattern.trim()}\\b` : pattern,
        category_id: category.id,
        account_id: null,
        amount_min_minor: null,
        amount_max_minor: null,
        source: 'default',
        hit_count: 0,
        is_enabled: true,
      });
    }
  }
  return rules;
}
