import { applyChanges } from '../data/dataset';
import type { ChangeSet, Dataset, Repository } from '../data/repository';
import { MIN_SCRIPT_VERSION, ScriptError, type ScriptClient } from '../data/scriptClient';
import { buildDefaultCategories, buildMissingCategories } from '../domain/defaultCategories';
import { buildDefaultRules, buildExtraRules, buildTransferRules } from '../domain/defaultRules';
import { strings } from '../ui/strings';

/**
 * Sequenza di avvio: controlla la versione dello script, legge i dati (creando schede e
 * intestazioni al primo avvio) e prepara le categorie predefinite una volta sola.
 * Ogni errore risale al chiamante, che lo mostra: nessuna scrittura se i dati non sono validi.
 */
export async function loadAll(
  client: Pick<ScriptClient, 'ping'>,
  repository: Repository,
  now: Date = new Date(),
): Promise<Dataset> {
  // Verifica della versione e lettura partono insieme: ogni chiamata allo script costa 1-2 s e
  // in sequenza si sommerebbero. La lettura non scrive nulla; prima di qualsiasi scrittura
  // (creazione delle schede, semi) si aspetta comunque l'esito della verifica.
  const pinged = client.ping();
  const firstLoad = repository.load().then(
    (loaded) => ({ ok: true as const, loaded }),
    (error: unknown) => ({ ok: false as const, error }),
  );

  const version = await pinged;
  if (version < MIN_SCRIPT_VERSION) {
    throw new ScriptError('outdated', strings.errors.scriptOutdated(version, MIN_SCRIPT_VERSION));
  }

  let data: Dataset;
  const first = await firstLoad;
  if (first.ok) {
    data = first.loaded;
  } else {
    // Foglio nuovo (o scheda mancante): si creano schede e intestazioni, poi si rilegge.
    const error = first.error;
    if (!(error instanceof ScriptError && error.code === 'missing_tab')) throw error;
    await repository.init();
    data = await repository.load();
  }

  // Categorie e regole predefinite si creano una volta sola: se l'utente le cancella, non tornano.
  const seedCategories = data.meta['defaults_seeded'] !== '1';
  const seedRules = data.meta['default_rules_seeded'] !== '1';
  // Regole dei giroconti: aggiunte una volta sola anche a chi aveva già le altre regole iniziali.
  const seedTransfers = data.meta['default_transfer_rules_seeded'] !== '1';
  // Secondo gruppo di regole (con la categoria Ads): aggiunto una volta sola anche ai fogli già in uso.
  const seedExtra = data.meta['default_rules_v2_seeded'] !== '1';
  // Categorie aggiunte in seguito (es. Regalo): create una volta sola anche per chi ha già le altre.
  const seedLater = data.meta['default_categories_v3_seeded'] !== '1';
  if (!seedCategories && !seedRules && !seedTransfers && !seedExtra && !seedLater) return data;

  const changes: ChangeSet = { meta: {} };
  const meta: Record<string, string> = {};
  let categories = data.categories;
  if (seedCategories) {
    meta['defaults_seeded'] = '1';
    if (data.categories.length === 0) {
      categories = buildDefaultCategories(now);
      changes.categories = { insert: categories };
    }
  }
  if (seedRules) {
    meta['default_rules_seeded'] = '1';
    // Solo se non ci sono già regole: non si aggiungono a quelle scritte dall'utente.
    const rules = data.categorizationRules.length === 0 ? buildDefaultRules(categories, now) : [];
    if (rules.length > 0) changes.categorizationRules = { insert: rules };
  }
  if (seedTransfers) {
    meta['default_transfer_rules_seeded'] = '1';
    const transfers = buildTransferRules(categories, now);
    if (transfers.length > 0) {
      const planned = changes.categorizationRules?.insert ?? [];
      changes.categorizationRules = { insert: [...planned, ...transfers] };
    }
  }
  if (seedExtra) {
    meta['default_rules_v2_seeded'] = '1';
    const planned = changes.categorizationRules?.insert ?? [];
    const extra = buildExtraRules(categories, [...data.categorizationRules, ...planned], now);
    if (extra.categories.length > 0) {
      changes.categories = {
        ...changes.categories,
        insert: [...(changes.categories?.insert ?? []), ...extra.categories],
      };
    }
    if (extra.rules.length > 0) {
      changes.categorizationRules = { insert: [...planned, ...extra.rules] };
    }
  }
  if (seedLater) {
    meta['default_categories_v3_seeded'] = '1';
    const known = [...data.categories, ...(changes.categories?.insert ?? [])];
    const created = buildMissingCategories(known, undefined, now);
    if (created.length > 0) {
      changes.categories = {
        ...changes.categories,
        insert: [...(changes.categories?.insert ?? []), ...created],
      };
    }
  }
  changes.meta = meta;
  await repository.save(changes);
  return applyChanges(data, changes);
}
