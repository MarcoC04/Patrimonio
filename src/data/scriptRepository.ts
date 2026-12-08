import { lastRequest } from './requestStats';
import { strings } from '../ui/strings';
import type { ColumnDef, EntityOf, TableDef } from './columns';
import {
  DataError,
  type ChangeSet,
  type DataIssue,
  type Dataset,
  type Repository,
  type TableChanges,
} from './repository';
import { rowsToObjects } from './rows';
import {
  accountsTable,
  assetsTable,
  categorizationRulesTable,
  categoriesTable,
  fxRatesTable,
  importBatchesTable,
  investmentTransactionsTable,
  metaTable,
  priceHistoryTable,
  SCHEMA_VERSION,
  transactionsTable,
} from './schema';
import type { AppendRequest } from './scriptClient';

/** Quanto serve del client dello script (permette di sostituirlo nei test). */
export interface ScriptApi {
  init(tabs: Record<string, readonly string[]>): Promise<number>;
  read(
    tabs: readonly string[],
    options?: { skipDeleted?: boolean },
  ): Promise<Record<string, string[][]>>;
  write(request: {
    appends?: readonly AppendRequest[];
    updates?: readonly AppendRequest[];
  }): Promise<void>;
  fx(
    date: string,
    symbols: readonly string[],
  ): Promise<{ date: string; rates: Record<string, string> }>;
}

const ALL_TABLES = [
  metaTable,
  accountsTable,
  categoriesTable,
  transactionsTable,
  fxRatesTable,
  assetsTable,
  investmentTransactionsTable,
  priceHistoryTable,
  importBatchesTable,
  categorizationRulesTable,
];

const META_DEFAULTS: Record<string, string> = {
  schema_version: SCHEMA_VERSION,
  base_currency: 'EUR',
  locale: 'it-IT',
};

type AnyColumns = Record<string, ColumnDef<unknown>>;

/** Legge una scheda: controlla le intestazioni (SchemaError) e valida ogni riga. */
function readTable<S extends AnyColumns>(
  table: TableDef<S>,
  values: string[][],
  issues: DataIssue[],
): EntityOf<S>[] {
  const records = rowsToObjects(values, table.headers, table.name);
  const entities: EntityOf<S>[] = [];
  records.forEach((record, index) => {
    if (Object.values(record).every((cell) => cell === '')) return; // riga completamente vuota
    const result = table.parse(record);
    if (result.ok) entities.push(result.value);
    // +2: la riga 1 del foglio è l'intestazione, `index` parte da 0.
    else issues.push({ table: table.name, row: index + 2, columns: result.columns });
  });
  return entities;
}

function assertUniqueKeys(table: string, keys: readonly string[]): void {
  if (new Set(keys).size !== keys.length) {
    throw new DataError(strings.errors.data.duplicateIds(table));
  }
}

/** Prepara le righe da scrivere; prima le rilegge con lo schema: nulla di non valido arriva al foglio. */
function toRequest<S extends AnyColumns>(
  table: TableDef<S>,
  entities: readonly EntityOf<S>[],
): AppendRequest {
  const rows = entities.map((entity) => {
    const row = table.toRow(entity);
    const check = table.parse(Object.fromEntries(table.headers.map((h, i) => [h, row[i] ?? ''])));
    if (!check.ok) {
      throw new DataError(strings.errors.data.invalidWrite(table.name, check.columns.join(', ')));
    }
    return row;
  });
  return { tab: table.name, headers: table.headers, rows };
}

function collect<S extends AnyColumns>(
  table: TableDef<S>,
  changes: TableChanges<EntityOf<S>> | undefined,
  appends: AppendRequest[],
  updates: AppendRequest[],
): void {
  if (changes?.insert?.length) appends.push(toRequest(table, changes.insert));
  if (changes?.update?.length) updates.push(toRequest(table, changes.update));
}

export interface TabProfile {
  name: string;
  ms: number;
  scriptMs: number | null;
  rows: number;
}

export class ScriptRepository implements Repository {
  /** Vero solo dopo una `load` riuscita: finché i dati non sono validati non si scrive. */
  private validated = false;
  /** Chiavi presenti in `_meta` all'ultima lettura: decidono tra inserimento e modifica. */
  private metaKeys = new Set<string>();

  constructor(private readonly api: ScriptApi) {}

  async init(): Promise<void> {
    await this.api.init(Object.fromEntries(ALL_TABLES.map((t) => [t.name, t.headers])));

    // _meta: scrive solo i valori mancanti (se ne esiste già uno, lo script rifiuterebbe il duplicato).
    const tabs = await this.api.read([metaTable.name]);
    const present = new Set(
      rowsToObjects(tabs[metaTable.name] ?? [], metaTable.headers, metaTable.name).map(
        (r) => r.key,
      ),
    );
    const missing = Object.entries(META_DEFAULTS).filter(([key]) => !present.has(key));
    if (missing.length > 0) {
      await this.api.write({
        appends: [
          {
            tab: metaTable.name,
            headers: metaTable.headers,
            rows: missing.map(([key, value]) => [key, value]),
          },
        ],
      });
    }
  }

  /**
   * Misura quanto costa leggere ogni scheda da sola (tempo totale, tempo dentro lo script e numero
   * di righe): solo numeri, nessun contenuto. Serve a trovare la scheda che rallenta il caricamento.
   */
  async profileTabs(): Promise<TabProfile[]> {
    const result: TabProfile[] = [];
    for (const table of ALL_TABLES) {
      const started = performance.now();
      const tabs = await this.api.read([table.name], { skipDeleted: true });
      const ms = Math.round(performance.now() - started);
      result.push({
        name: table.name,
        ms,
        scriptMs: lastRequest('read_script')?.ms ?? null,
        rows: Math.max(0, (tabs[table.name]?.length ?? 1) - 1),
      });
    }
    return result;
  }

  async load(): Promise<Dataset> {
    this.validated = false;
    // Le righe cancellate non servono all'app: non si scaricano (meno dati, caricamento più rapido).
    // Una sola richiesta per tutte le schede: dividerla in richieste parallele si è rivelato più
    // lento e meno affidabile (Apps Script le mette in coda e ne rifiuta alcune).
    const tabs = await this.api.read(
      ALL_TABLES.map((t) => t.name),
      { skipDeleted: true },
    );
    const issues: DataIssue[] = [];
    const values = (name: string) => tabs[name] ?? [];

    const meta = readTable(metaTable, values(metaTable.name), issues);
    const accounts = readTable(accountsTable, values(accountsTable.name), issues);
    const categories = readTable(categoriesTable, values(categoriesTable.name), issues);
    const transactions = readTable(transactionsTable, values(transactionsTable.name), issues);
    const fxRates = readTable(fxRatesTable, values(fxRatesTable.name), issues);
    const assets = readTable(assetsTable, values(assetsTable.name), issues);
    const investmentTransactions = readTable(
      investmentTransactionsTable,
      values(investmentTransactionsTable.name),
      issues,
    );
    const priceHistory = readTable(priceHistoryTable, values(priceHistoryTable.name), issues);
    const importBatches = readTable(importBatchesTable, values(importBatchesTable.name), issues);
    const categorizationRules = readTable(
      categorizationRulesTable,
      values(categorizationRulesTable.name),
      issues,
    );

    const first = issues[0];
    if (first) {
      throw new DataError(
        strings.errors.data.invalid(
          issues.length,
          first.table,
          first.row,
          first.columns.join(', '),
        ),
        issues,
      );
    }

    assertUniqueKeys(
      metaTable.name,
      meta.map((e) => e.key),
    );
    assertUniqueKeys(
      accountsTable.name,
      accounts.map((e) => e.id),
    );
    assertUniqueKeys(
      categoriesTable.name,
      categories.map((e) => e.id),
    );
    assertUniqueKeys(
      transactionsTable.name,
      transactions.map((e) => e.id),
    );
    assertUniqueKeys(
      fxRatesTable.name,
      fxRates.map((e) => e.id),
    );
    assertUniqueKeys(
      assetsTable.name,
      assets.map((e) => e.id),
    );
    assertUniqueKeys(
      investmentTransactionsTable.name,
      investmentTransactions.map((e) => e.id),
    );
    assertUniqueKeys(
      priceHistoryTable.name,
      priceHistory.map((e) => e.id),
    );
    assertUniqueKeys(
      importBatchesTable.name,
      importBatches.map((e) => e.id),
    );
    assertUniqueKeys(
      categorizationRulesTable.name,
      categorizationRules.map((e) => e.id),
    );

    const metaMap = Object.fromEntries(meta.map((e) => [e.key, e.value]));
    if (metaMap['schema_version'] !== SCHEMA_VERSION) {
      throw new DataError(strings.errors.data.unsupportedVersion);
    }

    this.metaKeys = new Set(meta.map((e) => e.key));
    this.validated = true;
    return {
      accounts: accounts.filter((e) => !e.deleted),
      categories: categories.filter((e) => !e.deleted),
      transactions: transactions.filter((e) => !e.deleted),
      fxRates: fxRates.filter((e) => !e.deleted),
      assets: assets.filter((e) => !e.deleted),
      investmentTransactions: investmentTransactions.filter((e) => !e.deleted),
      priceHistory: priceHistory.filter((e) => !e.deleted),
      importBatches: importBatches.filter((e) => !e.deleted),
      categorizationRules: categorizationRules.filter((e) => !e.deleted),
      meta: metaMap,
    };
  }

  exportAll(): Promise<Record<string, string[][]>> {
    return this.api.read(ALL_TABLES.map((t) => t.name));
  }

  fetchRates(
    date: string,
    symbols: readonly string[],
  ): Promise<{ date: string; rates: Record<string, string> }> {
    return this.api.fx(date, symbols);
  }

  async save(changes: ChangeSet): Promise<void> {
    if (!this.validated) throw new DataError(strings.errors.data.notLoaded);

    const appends: AppendRequest[] = [];
    const updates: AppendRequest[] = [];
    collect(accountsTable, changes.accounts, appends, updates);
    collect(categoriesTable, changes.categories, appends, updates);
    collect(transactionsTable, changes.transactions, appends, updates);
    collect(fxRatesTable, changes.fxRates, appends, updates);
    collect(assetsTable, changes.assets, appends, updates);
    collect(investmentTransactionsTable, changes.investmentTransactions, appends, updates);
    collect(priceHistoryTable, changes.priceHistory, appends, updates);
    collect(importBatchesTable, changes.importBatches, appends, updates);
    collect(categorizationRulesTable, changes.categorizationRules, appends, updates);

    // _meta: i valori nuovi si aggiungono, quelli già presenti si riscrivono (la chiave è `key`).
    const metaEntries = Object.entries(changes.meta ?? {}).map(([key, value]) => ({ key, value }));
    const newMeta = metaEntries.filter((e) => !this.metaKeys.has(e.key));
    const oldMeta = metaEntries.filter((e) => this.metaKeys.has(e.key));
    if (newMeta.length > 0) appends.push(toRequest(metaTable, newMeta));
    if (oldMeta.length > 0) updates.push(toRequest(metaTable, oldMeta));

    if (appends.length === 0 && updates.length === 0) return;
    // Una sola richiesta: lo script la esegue in modo atomico (tutto o niente).
    await this.api.write({ appends, updates });
    for (const entry of newMeta) this.metaKeys.add(entry.key);
  }
}
