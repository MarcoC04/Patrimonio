/** Tutte le stringhe della UI, in italiano, in un unico punto (pronte per eventuale i18n). */
export const strings = {
  appTitle: 'Patrimonio',

  nav: {
    label: 'Navigazione principale',
    dashboard: 'Dashboard',
    transactions: 'Movimenti',
    import: 'Importa',
    investments: 'Investimenti',
    settings: 'Impostazioni',
    sections: 'Sezioni',
    newMovement: 'Nuovo movimento',
  },

  overview: {
    hero: {
      title: 'Patrimonio netto',
      change: (range: string) => `${range}`,
      periodSince: (date: string) => `dal ${date}`,
      periodMax: 'dall’inizio',
      composition: 'Composizione',
    },
    wealth: {
      title: 'Patrimonio per conto e investimenti',
      center: 'Totale',
      investments: 'Investimenti',
      empty: 'Nessun conto con saldo positivo: aggiungi un conto e importa un estratto.',
      chartLabel: (total: string) =>
        `Ripartizione del patrimonio per conto e investimenti, totale ${total}`,
    },
    trend: {
      title: 'Andamento del patrimonio',
      accounts: 'Conti',
      investments: 'Investimenti',
      total: 'Totale',
      date: 'Data',
      empty: 'Nessun dato nel periodo scelto.',
      chartLabel: (range: string) => `Andamento del patrimonio ${range}`,
    },
    drivers: {
      title: 'Da dove viene la variazione',
      total: 'Variazione del patrimonio',
      savings: 'Risparmio (entrate meno spese)',
      other: 'Investimenti, cambi e altro',
      otherHint: 'È la differenza: quello che non si spiega con entrate e spese.',
    },
    ranking: {
      compareTitle: 'Classifica: spese e entrate a confronto',
      compareMonths: 'Mesi a confronto: entrate e spese',
      compareMonthsHint: 'Dal mese in cui risparmi di più a quello in cui risparmi di meno.',
      expense: {
        title: 'Classifica delle spese',
        months: 'Spese mese per mese',
        short: 'Spese',
        topMonth: 'Mese più caro',
        categories: 'Dove spendi di più',
      },
      income: {
        title: 'Classifica delle entrate',
        months: 'Entrate mese per mese',
        short: 'Entrate',
        topMonth: 'Mese migliore',
        categories: 'Da dove arrivano i soldi',
      },
      bestMonth: 'Mese in cui risparmi di più',
      worstMonth: 'Mese in cui risparmi di meno',
      empty: 'Nessun movimento nel periodo scelto.',
      average: 'media',
      openMovements: 'Vedi i movimenti',
      chartLabel: (title: string) => `${title}: colonne mese per mese, il più alto è evidenziato`,
    },
    kpi: {
      income: 'Entrate',
      expenses: 'Spese',
      savings: 'Risparmio',
      savingsRate: 'Tasso di risparmio',
      avgExpense: 'Spesa media mensile',
      liquidity: 'Liquidità',
      investments: 'Investimenti',
      roi: 'Rendimento',
      vsPrevious: 'rispetto al periodo precedente',
      ofIncome: 'delle entrate',
      perMonth: 'al mese',
    },
    savings: {
      title: 'Risparmio mese per mese',
      net: 'Risparmio',
      rate: 'Tasso',
      empty: 'Nessun movimento nel periodo scelto.',
      chartLabel: (range: string) => `Risparmio mese per mese ${range}`,
    },
    importCta: 'Importa un estratto conto',
    flow: {
      title: 'Entrate e spese per mese',
      income: 'Entrate',
      expense: 'Spese',
      empty: 'Nessun movimento nel periodo scelto.',
      chartLabel: (range: string) => `Entrate e spese mese per mese ${range}`,
    },
    expenses: {
      title: 'Spese',
      empty: 'Nessuna spesa nel periodo scelto.',
      total: 'Totale spese',
      hint: 'A confronto con il periodo precedente.',
      noCompare: 'Scegli un periodo con uno precedente (non “Max”) per vedere i confronti.',
      previous: (amount: string) => `prima ${amount}`,
    },
    income: {
      title: 'Entrate',
      empty: 'Nessuna entrata nel periodo scelto.',
      total: 'Totale entrate',
    },
    accounts: {
      title: 'Saldi dei conti',
      empty: 'Nessun conto da mostrare.',
      total: 'Totale',
    },
    split: {
      label: 'Raggruppa per',
      category: 'Per categoria',
      merchant: 'Per azienda',
      topFive: 'Le prime cinque per importo.',
    },
    monthly: {
      label: 'Mostra',
      flow: 'Entrate e spese',
      savings: 'Risparmio',
    },
    merchants: {
      count: (n: number) => (n === 1 ? '1 movimento' : `${n} movimenti`),
    },
    investments: {
      title: 'Investimenti',
      empty: 'Nessun investimento. Aggiungili dalla sezione Investimenti o importa Trade Republic.',
      value: 'Valore',
      gain: 'Guadagno',
      total: 'Totale',
      quantity: (q: string) => `${q} quote`,
    },
    month: {
      expense: {
        title: 'Spese del mese',
        empty: 'Nessuna spesa questo mese.',
        lastMonth: (amount: string) => `Mese scorso: ${amount}`,
        percentOfLast: (percent: number) => `${percent}% di quanto speso lo scorso mese`,
        vsSameDay: 'rispetto allo stesso giorno del mese scorso',
        ring: (percent: number) => `${percent}% della spesa del mese scorso`,
      },
      income: {
        title: 'Entrate del mese',
        empty: 'Nessuna entrata questo mese.',
        lastMonth: (amount: string) => `Mese scorso: ${amount}`,
        percentOfLast: (percent: number) => `${percent}% di quanto incassato lo scorso mese`,
        vsSameDay: 'rispetto allo stesso giorno del mese scorso',
        ring: (percent: number) => `${percent}% delle entrate del mese scorso`,
      },
      note: 'Mese in corso: non cambia con il periodo.',
    },
  },

  filters: {
    title: 'Filtri',
    period: 'Periodo',
    presets: {
      '1M': '1M',
      '3M': '3M',
      '6M': '6M',
      YTD: 'Quest’anno',
      '1A': '1A',
      MAX: 'Max',
      custom: 'Personalizzato',
    },
    /** Nomi per esteso, per il riepilogo accanto al pulsante dei filtri. */
    presetNames: {
      '1M': 'Ultimo mese',
      '3M': 'Ultimi 3 mesi',
      '6M': 'Ultimi 6 mesi',
      YTD: 'Quest’anno',
      '1A': 'Ultimo anno',
      MAX: 'Tutto il periodo',
      custom: 'Personalizzato',
    },
    open: 'Apri i filtri',
    from: 'Dal',
    to: 'Al',
    sinceDate: (date: string) => `Dal ${date}`,
    untilDate: (date: string) => `Fino al ${date}`,
    accounts: 'Conti',
    allAccounts: 'Tutti i conti',
    accountsCount: (count: number) => (count === 1 ? '1 conto' : `${count} conti`),
    reset: 'Azzera filtri',
  },

  notifications: {
    title: 'Notifiche',
    button: 'Notifiche: nessuna',
    buttonWith: (count: number) =>
      count === 1
        ? 'Notifiche: 1 movimento da categorizzare'
        : `Notifiche: ${count} movimenti da categorizzare`,
    none: 'Nessuna notifica: tutti i movimenti hanno una categoria.',
    uncategorized: (count: number) =>
      count === 1 ? '1 movimento senza categoria' : `${count} movimenti senza categoria`,
    uncategorizedText:
      'Scegli la categoria una volta: con “Ricorda” dal prossimo estratto verrà assegnata da sola.',
    open: 'Vedi i movimenti',
  },

  /** Conferme, messaggi di esito e "Annulla" dopo un'eliminazione. */
  feedback: {
    cancel: 'Annulla',
    confirm: 'Conferma',
    undo: 'Annulla',
    undoDone: 'Ripristinato.',
    movement: {
      deleteTitle: 'Eliminare il movimento?',
      deleteMessage: (description: string, amount: string, date: string) =>
        `${description || 'Senza descrizione'} · ${amount} · ${date}. Il saldo del conto si aggiorna. Subito dopo potrai annullare.`,
      transferTitle: 'Eliminare il giroconto?',
      transferTwoSides:
        'Verranno eliminati entrambi i lati, uno per ogni conto. Subito dopo potrai annullare.',
      transferOneSide: 'Il saldo del conto si aggiorna. Subito dopo potrai annullare.',
      deleted: 'Movimento eliminato.',
      transferDeleted: 'Giroconto eliminato.',
      saved: 'Movimento salvato.',
      updated: 'Movimento aggiornato.',
    },
    category: {
      deleteTitle: (name: string) => `Eliminare la categoria “${name}”?`,
      deleteMessage: 'Nessun movimento la usa. Subito dopo potrai annullare.',
      deleted: 'Categoria eliminata.',
      saved: 'Categoria salvata.',
    },
    account: {
      deleteTitle: (name: string) => `Eliminare il conto “${name}”?`,
      deleteMessage: 'Non ha movimenti. Subito dopo potrai annullare.',
      deleted: 'Conto eliminato.',
      saved: 'Conto salvato.',
    },
    asset: {
      deleteTitle: (name: string) => `Eliminare “${name}”?`,
      deleteMessage: 'Verranno eliminati anche i suoi prezzi. Subito dopo potrai annullare.',
      deleted: 'Asset eliminato.',
      added: 'Asset aggiunto.',
      priceSaved: 'Prezzo aggiornato.',
    },
    operation: {
      deleteTitle: 'Eliminare l’operazione?',
      deleteMessage:
        'La quantità e il valore dell’asset si ricalcolano. Subito dopo potrai annullare.',
      deleted: 'Operazione eliminata.',
      saved: 'Operazione registrata.',
    },
    importUndo: { title: 'Annullare l’importazione?', confirmLabel: 'Annulla importazione' },
    pinReset: { confirmLabel: 'Rimuovi PIN e chiave' },
  },

  common: {
    save: 'Salva',
    saving: 'Salvataggio…',
    cancel: 'Annulla',
    close: 'Chiudi',
    edit: 'Modifica',
    delete: 'Elimina',
    archive: 'Archivia',
    restore: 'Ripristina',
    reload: 'Ricarica dati',
    retry: 'Riprova',
    loading: 'Caricamento',
    goToSettings: 'Vai alle Impostazioni',
    noneOption: '— nessuna —',
  },

  privacy: {
    hide: 'Nascondi i valori',
    show: 'Mostra i valori',
  },

  dashboard: {
    title: 'Dashboard',
    views: {
      label: 'Cosa vuoi vedere',
      general: 'Generale',
      expenses: 'Spese',
      income: 'Entrate',
    },
    subtitle: 'La tua situazione finanziaria',
    customize: {
      open: 'Personalizza la dashboard',
      hint: 'Scegli quali riquadri vedere e in che ordine.',
      title: 'Personalizza la dashboard',
      intro:
        'Spunta i riquadri da mostrare e trascina le maniglie per cambiarne l’ordine (da tastiera: frecce su e giù sulla maniglia). Ogni vista (Generale, Spese, Entrate) ha il suo ordine. La scelta vale su tutti i tuoi dispositivi.',
      drag: (name: string) => `Trascina per spostare: ${name}`,
      show: 'Mostra',
      hiddenTag: 'nascosto',
      reset: 'Ripristina ordine iniziale',
      saved: 'Dashboard aggiornata.',
      allHidden:
        'Hai nascosto tutti i riquadri. Usa “Personalizza la dashboard” per mostrarli di nuovo.',
    },
    widgets: {
      wealth: 'Patrimonio netto',
      wealthDonut: 'Torta del patrimonio',
      trend: 'Andamento del patrimonio',
      drivers: 'Da dove viene la variazione',
      ranking: 'Classifica',
      kpis: 'Indicatori del periodo',
      expenses: 'Spese per categoria o azienda',
      month: 'Spese o entrate del mese',
      flow: 'Entrate, spese e risparmio per mese',
      income: 'Entrate per categoria o azienda',
      accounts: 'Saldi dei conti',
      investments: 'Investimenti',
    },
    year: {
      groupLabel: 'Anno',
      current: 'anno in corso',
    },
    kpi: {
      netWorth: 'Patrimonio netto',
      income: 'Entrate',
      expenses: 'Spese',
      savings: 'Risparmio',
      netWorthNote: (when: string) => `al ${when}`,
      noData: '—',
    },
    rates: {
      loading: 'Calcolo dei cambi in corso…',
      missing: (currencies: string) =>
        `Cambio non disponibile per: ${currencies}. Il totale non comprende questi conti.`,
    },
    netWorthChart: {
      title: 'Patrimonio netto per mese',
      empty: 'Nessun dato: aggiungi un conto per vedere l’andamento del patrimonio.',
      chartLabel: (year: number) => `Patrimonio netto mese per mese nel ${year}`,
      balance: 'Patrimonio',
    },
    flowChart: {
      title: 'Entrate, spese e flusso di cassa per mese',
      empty: 'Nessun dato: non ci sono movimenti in questo anno.',
      chartLabel: (year: number) => `Entrate, spese e flusso di cassa mese per mese nel ${year}`,
      income: 'Entrate',
      expense: 'Spese',
      flow: 'Flusso di cassa',
    },
    assets: {
      title: 'Conti e investimenti',
      empty: 'Nessun dato: nessun conto con un saldo positivo e nessun investimento.',
      total: 'Totale',
      chartLabel: (total: string) => `Divisione tra conti e investimenti: totale ${total}`,
      accounts: 'Conti',
      investments: 'Investimenti',
      kinds: {
        checking: 'Conti correnti',
        savings: 'Conto deposito',
        cash: 'Contanti',
        brokerage: 'Liquidità del conto di investimento',
        investments: 'Investimenti (asset)',
      },
    },
    unpriced: (names: string) =>
      `Nessun prezzo noto per: ${names}. Non sono compresi nel patrimonio: aggiorna il prezzo in Investimenti.`,
    incomeByCategory: {
      title: 'Entrate per categoria',
      empty: 'Nessun dato: non ci sono entrate in questo anno.',
      chartLabel: (year: number, total: string) =>
        `Entrate del ${year} per categoria: totale ${total}`,
    },
    expensesByCategory: {
      title: 'Spese per categoria',
      empty: 'Nessun dato: non ci sono spese in questo anno.',
      chartLabel: (year: number, total: string) =>
        `Spese del ${year} per categoria: totale ${total}`,
    },
    categories: {
      total: 'Totale',
      others: 'Altre categorie',
      uncategorized: 'Da categorizzare',
      openMovements: (name: string) => `Vedi i movimenti: ${name}`,
    },
    table: {
      showData: 'Mostra i dati',
      month: 'Mese',
      netWorth: 'Patrimonio',
      income: 'Entrate',
      expense: 'Spese',
      flow: 'Flusso',
    },
  },

  pages: {
    transactions: {
      title: 'Movimenti',
      empty: 'Nessun movimento. Qui vedrai spese ed entrate.',
    },
    investments: {
      title: 'Investimenti',
      empty: 'Nessun investimento. Qui vedrai asset, rendimento e allocazione.',
    },
    settings: {
      title: 'Impostazioni',
    },
  },

  appearance: {
    title: 'Aspetto',
    intro:
      'Stile Liquid Glass: riquadri di vetro con sfocatura e riflessi. Le scelte valgono solo su questo dispositivo e si vedono subito.',
    glass: 'Liquid Glass',
    glassHint: 'Superfici di vetro semitrasparente. Spento: riquadri pieni.',
    intensity: 'Intensità del vetro',
    intensityHint: 'Più forte = più sfocato e più trasparente.',
    levels: { soft: 'Leggero', medium: 'Medio', strong: 'Forte' },
    highlights: 'Riflessi sui bordi',
    highlightsHint: 'Una luce chiara sul bordo dei riquadri.',
    glow: 'Sfondo con aloni di colore',
    glowHint: 'Macchie di colore dietro al vetro: è ciò che il vetro sfoca.',
    reset: 'Ripristina l’aspetto iniziale',
    systemNote:
      'Se sul dispositivo hai attivato “Riduci trasparenza”, l’app usa riquadri pieni anche con il vetro acceso.',
    preview: 'Anteprima',
    previewText: 'Così appare un riquadro con le impostazioni scelte.',
  },

  settingsList: {
    back: 'Impostazioni',
    sections: {
      connection: {
        title: 'Collegamento al foglio',
        description: 'Indirizzo dello script e chiave segreta',
      },
      accounts: { title: 'Conti', description: 'Saldi iniziali, valute e conti archiviati' },
      categories: { title: 'Categorie', description: 'Spese, entrate e sottocategorie' },
      appearance: { title: 'Aspetto', description: 'Liquid Glass, trasparenza e sfondo' },
      pin: { title: 'Sicurezza', description: 'PIN e blocco automatico' },
      export: { title: 'Esporta i dati', description: 'Copia di tutti i dati in CSV o JSON' },
      about: { title: 'Informazioni', description: 'Versione dell’app e backup' },
    },
  },

  connection: {
    title: 'Collegamento al foglio',
    keyLabel: 'Chiave segreta',
    keyPlaceholder: 'Incolla la chiave dello script',
    saveKey: 'Salva chiave',
    removeKey: 'Rimuovi chiave',
    keySaved: 'Chiave salvata su questo dispositivo.',
    keyMissing: 'Nessuna chiave salvata.',
    test: 'Prova il collegamento',
    testing: 'Prova in corso…',
    testOk: (version: number) => `Collegamento riuscito (versione dello script: ${version}).`,
  },

  about: {
    title: 'Versione e aggiornamenti',
    version: (id: string) => `Versione dell’app in uso: ${id}`,
    check: 'Cerca aggiornamenti',
    checking: 'Controllo in corso…',
    checked: 'Controllo eseguito: se c’è una versione nuova l’app si ricarica da sola.',
    measure: 'Misura la velocità di ogni scheda',
    measuring: 'Misuro…',
    tabColumn: 'Scheda',
    rowsColumn: 'Righe',
    totalColumn: 'Totale (s)',
    scriptColumn: 'Nello script (s)',
    scriptTime: (ms: number) =>
      `Dentro lo script la lettura è durata ${(ms / 1000).toFixed(1).replace('.', ',')} s: il resto del tempo è rete e risposta di Google.`,
    loadTimes: (totalMs: number, readMs: number | null, pingMs: number | null) => {
      const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;
      const parts = [`Ultimo caricamento dei dati: ${seconds(totalMs)}`];
      if (readMs !== null) parts.push(`lettura del foglio ${seconds(readMs)}`);
      if (pingMs !== null) parts.push(`verifica del collegamento ${seconds(pingMs)}`);
      return `${parts.join(' · ')}.`;
    },
  },

  pin: {
    title: 'Blocco con PIN',
    notice:
      'Il PIN blocca solo l’interfaccia di questa app su questo dispositivo: non cifra né protegge i dati nel foglio Google.',
    enabled: 'Il PIN è attivo.',
    disabled: 'Il PIN non è attivo.',
    newPin: 'Nuovo PIN (4-8 cifre)',
    confirmPin: 'Ripeti il PIN',
    currentPin: 'PIN attuale',
    enable: 'Attiva il PIN',
    change: 'Cambia PIN',
    remove: 'Rimuovi il PIN',
    lockNow: 'Blocca ora',
    autolock: 'Blocco automatico dopo',
    minutes: (count: number) => (count === 1 ? '1 minuto' : `${count} minuti`),
    saved: 'PIN salvato.',
    removed: 'PIN rimosso.',
    issues: {
      format: 'Il PIN deve avere da 4 a 8 cifre.',
      mismatch: 'I due PIN non coincidono.',
      wrongCurrent: 'PIN attuale errato.',
      storage: 'Impossibile salvare il PIN su questo dispositivo.',
    },
    screen: {
      title: 'App bloccata',
      label: 'PIN',
      unlock: 'Sblocca',
      wrong: 'PIN errato.',
      wait: (seconds: number) => `Troppi tentativi. Riprova tra ${seconds} secondi.`,
      forgot: 'PIN dimenticato',
      forgotWarning:
        'Verranno rimossi da questo dispositivo il PIN e la chiave salvata: dovrai reinserire la chiave. I dati nel foglio non vengono toccati.',
      forgotConfirm: 'Rimuovere il PIN e la chiave da questo dispositivo?',
    },
  },

  investments: {
    title: 'Investimenti',
    empty:
      'Nessun investimento. Aggiungi un asset che possiedi: quantità, prezzo pagato e prezzo attuale.',
    addAsset: 'Aggiungi asset',
    trend: {
      title: 'Andamento del valore',
      empty: 'Servono almeno due date con un valore: aggiungi un asset e il suo prezzo.',
      chartLabel: (range: string) => `Valore degli investimenti nel tempo, ${range}`,
      date: 'Data',
      value: 'Valore',
      cost: 'Costo',
      sinceStart: (date: string) => `Dall’inizio al ${date}`,
    },
    allocation: {
      title: 'Ripartizione',
      empty: 'Nessun asset con un valore: aggiungi un asset e il suo prezzo.',
      center: 'Totale',
      byClass: 'Per tipo',
      byAsset: 'Per asset',
      chartLabel: (total: string) => `Ripartizione degli investimenti, totale ${total}`,
    },
    ranking: {
      title: 'Chi ha reso di più',
      hint: 'Guadagno di ogni asset nel periodo scelto.',
      empty: 'Nessun asset valutabile nel periodo scelto.',
    },
    recent: {
      title: 'Ultime operazioni',
      empty: 'Nessuna operazione registrata.',
    },
    summary: {
      periodValue: 'Valore a fine periodo',
      periodNet: 'Versato nel periodo',
      periodGain: 'Guadagno nel periodo',
      periodRoi: 'Rendimento del periodo',
      activity: (buys: string, sells: string) =>
        `Nel periodo: acquisti ${buys} · vendite ${sells}.`,
      asOf: (date: string) => `Valori al ${date}.`,
      sinceStart: (paid: string) => `Dall’inizio: pagato ${paid} · guadagno`,
      excluded: (count: number) =>
        count === 1
          ? '1 asset non è nei totali del periodo: manca un prezzo o un cambio a inizio o a fine periodo.'
          : `${count} asset non sono nei totali del periodo: manca un prezzo o un cambio a inizio o a fine periodo.`,
      note: 'Valori in euro. Guadagno del periodo = valore a fine − valore a inizio − (acquisti − vendite). Rendimento del periodo = guadagno / (valore a inizio + acquisti): è una misura semplice, non pesata per il tempo.',
    },
    classes: {
      equity: 'Azioni',
      bond: 'Obbligazioni',
      etf: 'ETF',
      crypto: 'Criptovalute',
      commodity: 'Materie prime',
      real_estate: 'Immobili',
      cash: 'Liquidità',
      other: 'Altro',
    },
    holdingForm: {
      title: 'Nuovo asset',
      name: 'Nome',
      namePlaceholder: 'Es. ETF azionario mondo',
      symbol: 'Simbolo (facoltativo)',
      isin: 'ISIN (facoltativo)',
      assetClass: 'Tipo',
      currency: 'Valuta',
      quantity: 'Quantità posseduta',
      quantityHint: 'Per i decimali usa la virgola, ad esempio 0,125.',
      purchasePrice: 'Prezzo pagato per unità',
      purchaseDate: 'Data dell’acquisto',
      fees: 'Commissioni pagate (facoltative)',
      account: 'Conto in cui è detenuto (facoltativo)',
      noAccount: '— nessuno —',
      currentPrice: 'Prezzo attuale per unità (facoltativo)',
      currentPriceHint: 'Se lo lasci vuoto, si usa il prezzo pagato.',
      fxHint:
        'Asset in valuta estera: si usa il cambio del giorno dell’acquisto, salvato insieme all’operazione.',
    },
    tradeForm: {
      buyTitle: (name: string) => `Acquisto: ${name}`,
      sellTitle: (name: string) => `Vendita: ${name}`,
      quantity: 'Quantità',
      unitPrice: 'Prezzo per unità',
      date: 'Data',
      fees: 'Commissioni (facoltative)',
      account: 'Conto in cui è detenuto (facoltativo)',
      noAccount: '— nessuno —',
    },
    priceForm: {
      title: (name: string) => `Aggiorna il prezzo: ${name}`,
      price: 'Prezzo per unità',
      date: 'Data del prezzo',
    },
    position: {
      quantity: 'Quantità',
      price: 'Prezzo',
      value: 'Valore',
      paid: 'Pagato',
      gain: 'Guadagno dall’inizio',
      avgCost: 'Costo medio',
      weight: 'Peso nel portafoglio',
      unrealized: 'Non realizzato',
      realized: 'Realizzato',
      priceTrend: 'Prezzo nel periodo',
      priceOld: (days: number) =>
        `Prezzo di ${days} giorni fa: aggiornalo per avere valori corretti.`,
      periodGain: 'Guadagno nel periodo',
      periodMissing: 'Non calcolabile: manca un prezzo o un cambio',
      priceDate: (date: string) => `al ${date}`,
      noPrice: 'Nessun prezzo noto: aggiornalo per includerlo nel patrimonio.',
      noRate: 'Cambio non disponibile: la posizione non è compresa nei totali.',
    },
    actions: {
      buy: 'Acquisto',
      sell: 'Vendita',
      updatePrice: 'Aggiorna prezzo',
      deleteAsset: 'Elimina asset',
    },
    operations: {
      noneInPeriod: 'Nessuna operazione nel periodo scelto.',
      title: 'Operazioni',
      buy: 'Acquisto',
      sell: 'Vendita',
      row: (type: string, quantity: string, price: string) => `${type} di ${quantity} a ${price}`,
      cannotDelete:
        'Non si può eliminare: la quantità scenderebbe sotto zero in qualche momento. Elimina prima le vendite successive.',
      cannotDeleteAsset: 'L’asset ha delle operazioni: eliminale prima.',
    },
    issues: {
      name: 'Inserisci un nome.',
      name_taken: 'Esiste già un asset con questo nome.',
      currency: 'Scegli una valuta tra quelle disponibili.',
      isin: 'L’ISIN non è valido (12 caratteri, ad esempio IE00B4L5Y983).',
      asset_class: 'Scegli il tipo di asset.',
      asset: 'Scegli un asset.',
      type: 'Scegli acquisto o vendita.',
      date: 'Data non valida.',
      quantity:
        'Quantità non valida: scrivi un numero maggiore di zero. Per i decimali usa la virgola (0,125).',
      unit_price:
        'Prezzo non valido: scrivi un numero maggiore di zero (per i decimali usa la virgola).',
      fees: 'Commissioni non valide (esempio: 1,50).',
      fx_rate: 'Tasso di cambio non disponibile: riprova tra poco.',
      account: 'Il conto scelto non esiste.',
      insufficient: 'Non puoi vendere più di quanto possiedi.',
      price:
        'Prezzo non valido: scrivi un numero maggiore di zero (per i decimali usa la virgola).',
      current_price:
        'Prezzo attuale non valido: scrivi un numero maggiore di zero oppure lascialo vuoto.',
    },
  },

  exportData: {
    title: 'Esporta i dati',
    description:
      'Scarica una copia completa dei tuoi dati (anche le righe eliminate) sul dispositivo. Il file non passa da nessun server.',
    json: 'Esporta JSON',
    csv: 'Esporta CSV (zip)',
    exporting: 'Esportazione in corso…',
    done: (filename: string) => `Esportato: ${filename}`,
    iosHint: 'Su iPhone il file si apre in anteprima: usa Condividi, poi “Salva su File”.',
  },

  accounts: {
    title: 'Conti',
    empty: 'Nessun conto. Aggiungine uno per iniziare.',
    add: 'Aggiungi conto',
    formAdd: 'Nuovo conto',
    formEdit: 'Modifica conto',
    name: 'Nome',
    institution: 'Banca o istituto',
    type: 'Tipo',
    currency: 'Valuta',
    currencyLocked: 'La valuta non si cambia dopo la creazione del conto.',
    openingBalance: 'Saldo iniziale',
    openingBalanceHint:
      'Facoltativo: se lo lasci vuoto lo ricava l’importazione degli estratti conto (esempio: 1.500,00).',
    currentBalance: 'Saldo reale oggi (facoltativo)',
    currentBalanceHint:
      'Se il saldo del conto non torna, scrivi qui quello che il conto ha davvero oggi: l’app ricalcola da sola il saldo iniziale.',
    currentBalanceInvalid: 'Saldo non valido (esempio: 1.234,56).',
    openingDate: 'Data del saldo iniziale',
    openingDateHint:
      'Si sposta da sola alla prima riga quando importi un estratto con movimenti precedenti.',
    balance: 'Saldo',
    archivedTitle: 'Conti archiviati',
    types: {
      checking: 'Conto corrente',
      savings: 'Conto deposito',
      cash: 'Contanti',
      brokerage: 'Conto di investimento',
    },
    cannotDelete: (count: number) =>
      `Il conto ha ${count} ${count === 1 ? 'movimento' : 'movimenti'}: non si può eliminare, ma puoi archiviarlo.`,
    issues: {
      name: 'Inserisci un nome.',
      name_taken: 'Esiste già un conto con questo nome.',
      currency: 'Scegli una valuta tra quelle disponibili.',
      opening_balance: 'Saldo iniziale non valido (esempio: 1.500,00).',
      opening_date: 'Data non valida.',
    },
  },

  categories: {
    title: 'Categorie',
    add: 'Aggiungi categoria',
    formAdd: 'Nuova categoria',
    formEdit: 'Modifica categoria',
    name: 'Nome',
    kind: 'Tipo',
    parent: 'Categoria madre',
    kinds: { expense: 'Spese', income: 'Entrate', transfer: 'Giroconti' },
    kindsSingular: { expense: 'Spesa', income: 'Entrata', transfer: 'Giroconto' },
    cannotDelete: (transactions: number, children: number) => {
      const reasons: string[] = [];
      if (transactions > 0) {
        reasons.push(`${transactions} ${transactions === 1 ? 'movimento' : 'movimenti'}`);
      }
      if (children > 0) {
        reasons.push(`${children} ${children === 1 ? 'sottocategoria' : 'sottocategorie'}`);
      }
      return `La categoria ha ${reasons.join(' e ')}: non si può eliminare. Riassegnali prima.`;
    },
    issues: {
      name: 'Inserisci un nome.',
      name_taken: 'Esiste già una categoria con questo nome per questo tipo.',
      parent: 'La categoria madre non è valida (deve essere di primo livello e dello stesso tipo).',
    },
  },

  transactions: {
    title: 'Movimenti',
    add: 'Nuovo movimento',
    formAdd: 'Nuovo movimento',
    formEdit: 'Modifica movimento',
    kinds: { expense: 'Spesa', income: 'Entrata', transfer: 'Giroconto' },
    kind: 'Tipo di movimento',
    amount: 'Importo',
    amountHint: 'Scrivilo senza segno, ad esempio 12,34.',
    fxHint:
      'Conto in valuta estera: si usa il cambio del giorno del movimento, salvato insieme ad esso.',
    inEuro: (amount: string) => `≈ ${amount}`,
    date: 'Data',
    account: 'Conto',
    fromAccount: 'Dal conto',
    toAccount: 'Al conto',
    category: 'Categoria',
    toCategorize: 'Da categorizzare',
    description: 'Descrizione',
    notes: 'Note',
    noAccounts: 'Crea prima un conto in Impostazioni.',
    empty: 'Nessun movimento con questi filtri.',
    transferLabel: (from: string, to: string) => `Giroconto: ${from} → ${to}`,
    transferOption: 'Giroconto tra i miei conti',
    transferOneSided: 'Giroconto tra i miei conti',
    similar: {
      label: 'Ricorda e applica ai movimenti simili',
      pattern: 'Se la descrizione contiene',
      count: (count: number) =>
        count === 0
          ? 'Nessun altro movimento senza categoria o in “Altro” corrisponde.'
          : count === 1
            ? 'Verrà aggiornato anche 1 altro movimento senza categoria o in “Altro”.'
            : `Verranno aggiornati anche ${count} altri movimenti senza categoria o in “Altro”.`,
    },
    transferEditHint: 'I giroconti non si modificano: eliminalo e creane uno nuovo.',
    pairs: {
      title: 'Giroconti trovati',
      found: (count: number) =>
        count === 1
          ? 'Ho trovato 1 possibile giroconto tra i tuoi conti.'
          : `Ho trovato ${count} possibili giroconti tra i tuoi conti.`,
      hint: 'Un’uscita e un’entrata con lo stesso importo su due tuoi conti, a pochi giorni di distanza. Quelle sicure sono già selezionate: togli la spunta a quelle che non sono giroconti. Non contano più come spese o entrate.',
      ambiguous: (count: number) =>
        count === 1
          ? '1 movimento simile non è stato abbinato perché ci sono più possibilità: sistemalo a mano con “Giroconto tra i miei conti”.'
          : `${count} movimenti simili non sono stati abbinati perché ci sono più possibilità: sistemali a mano con “Giroconto tra i miei conti”.`,
      reasonBanks: 'La descrizione nomina la banca dell’altro conto',
      reasonAmount: 'Stesso importo, stessa data o il giorno dopo',
      reasonCheck: 'Stesso importo ma date distanti: da controllare',
      apply: (count: number) => `Collega ${count} ${count === 1 ? 'giroconto' : 'giroconti'}`,
      done: (count: number) =>
        count === 1 ? 'Collegato 1 giroconto.' : `Collegati ${count} giroconti.`,
    },
    bulk: {
      title: 'Categorizza in blocco',
      found: (proposed: number, candidates: number) =>
        `Le regole riconoscono ${proposed} dei ${candidates} movimenti senza categoria o in “Altro”.`,
      hint: 'Controlla le categorie proposte: togli la spunta ai movimenti che non vuoi cambiare. Importi, date e descrizioni non vengono toccati.',
      groupCount: (selected: number, total: number) =>
        selected === total ? `${total}` : `${selected} di ${total}`,
      apply: (count: number) => `Applica a ${count} ${count === 1 ? 'movimento' : 'movimenti'}`,
      done: (count: number) => `Categorizzati ${count} ${count === 1 ? 'movimento' : 'movimenti'}.`,
    },
    showMore: 'Mostra altri',
    search: {
      label: 'Cerca nei movimenti',
      placeholder: 'Cerca: descrizione, importo, conto, categoria…',
      clear: 'Cancella la ricerca',
      noResults: (query: string) => `Nessun movimento corrisponde a “${query}”.`,
    },
    day: { today: 'Oggi', yesterday: 'Ieri' },
    emptyActions: {
      add: 'Aggiungi un movimento',
      importFile: 'Importa un estratto conto',
    },
    select: {
      start: 'Seleziona',
      done: 'Fine',
      count: (n: number) => (n === 1 ? '1 selezionato' : `${n} selezionati`),
      all: (n: number) => `Seleziona tutti (${n})`,
      none: 'Deseleziona',
      row: (name: string) => `Seleziona: ${name}`,
      changeCategory: 'Cambia categoria',
      remove: 'Elimina',
      categoryTitle: 'Cambia categoria',
      categoryHint: (n: number) =>
        n === 1
          ? 'La nuova categoria verrà assegnata al movimento selezionato.'
          : `La nuova categoria verrà assegnata ai ${n} movimenti selezionati.`,
      transfersSkipped: (n: number) =>
        n === 1
          ? '1 giroconto selezionato non cambia categoria.'
          : `${n} giroconti selezionati non cambiano categoria.`,
      noneEligible: 'Tra i selezionati non c’è nessun movimento a cui cambiare categoria.',
      pick: 'Scegli la categoria',
      apply: (n: number) => `Applica a ${n} ${n === 1 ? 'movimento' : 'movimenti'}`,
      categoryDone: (n: number) =>
        n === 1 ? 'Categoria cambiata a 1 movimento.' : `Categoria cambiata a ${n} movimenti.`,
      deleteTitle: (n: number) =>
        n === 1 ? 'Eliminare 1 movimento?' : `Eliminare ${n} movimenti?`,
      deleteMessage:
        'I saldi dei conti si aggiornano; i giroconti si eliminano insieme all’altro lato. Subito dopo potrai annullare.',
      deleted: (n: number) => (n === 1 ? '1 movimento eliminato.' : `${n} movimenti eliminati.`),
    },
    categoryLink: {
      expense: (name: string) => `Solo spese: ${name}`,
      income: (name: string) => `Solo entrate: ${name}`,
      remove: 'Togli il filtro',
    },
    filters: {
      title: 'Filtri',
      from: 'Dal',
      to: 'Al',
      categories: 'Categorie',
      allCategories: 'Tutte le categorie',
      selectedCategories: (count: number) =>
        count === 1 ? '1 categoria selezionata' : `${count} categorie selezionate`,
      uncategorized: 'Senza categoria',
      reset: 'Azzera filtri',
    },
    summary: {
      income: 'Entrate',
      expense: 'Spese',
      net: 'Saldo',
      note: 'I giroconti non sono conteggiati.',
    },
    issues: {
      amount: 'Importo non valido: scrivi un numero maggiore di zero (esempio: 12,34).',
      date: 'Data non valida.',
      account: 'Scegli un conto.',
      currency: 'La valuta di questo conto non è supportata.',
      currency_mismatch: 'Il giroconto è possibile solo tra conti nella stessa valuta.',
      fx_rate: 'Tasso di cambio non disponibile: riprova tra poco.',
      before_opening: 'La data è precedente al saldo iniziale del conto.',
      category: 'La categoria non è adatta a questo tipo di movimento.',
      transfer: 'I giroconti non si possono modificare.',
      transfer_category: 'Manca la categoria “Trasferimento”: creala in Impostazioni.',
      same_account: 'Scegli due conti diversi.',
    },
  },

  importStatement: {
    pickAccount: 'Da quale conto vuoi importare?',
    sheetTitle: (account: string) => `Estratto conto: ${account}`,
    sheetIntro: (format: string) =>
      `Scegli il file dell’estratto (${format}). Resta sul dispositivo e non viene salvato.`,
    chooseFile: 'Scegli il file',
    needFormat: 'Per questo conto scegli prima il formato del file.',
    title: 'Importa estratto conto',
    anotherOne: 'Importa un altro estratto',
    goToMovements: 'Vai ai movimenti',
    step1: 'Per quale conto è l’estratto?',
    account: 'Conto',
    formatLabel: 'Formato',
    formatChange: 'Cambia',
    onlyToFix: (count: number) => `Mostra solo le righe da sistemare (${count})`,
    format: 'Formato del file',
    formatHint: 'Il formato scelto viene ricordato per questo conto; puoi cambiarlo quando vuoi.',
    chooseFormat: '— scegli il formato —',
    formatName: (label: string, kind: 'csv' | 'xlsx') =>
      `${label} (${kind === 'csv' ? 'CSV' : 'Excel'})`,
    file: 'Estratto conto',
    fileHint: (kind: 'csv' | 'xlsx') =>
      `Scegli il file ${kind === 'csv' ? 'CSV' : 'Excel (.xlsx)'}. Viene letto sul tuo dispositivo e scartato: non viene salvato né caricato da nessuna parte.`,
    needAccountAndFormat: 'Scegli prima il conto e il formato.',
    noAccounts: 'Crea prima un conto in Impostazioni.',
    reading: 'Lettura del file…',
    previewTitle: 'Controlla i movimenti',
    previewHint:
      'Puoi cambiare data, descrizione, importo e categoria, oppure togliere la spunta alle righe da non importare.',
    fileAlready:
      'Questo file risulta già importato su questo conto: i movimenti sono già presenti.',
    summary: (included: number, total: number) => `${included} di ${total} righe da importare`,
    duplicates: (count: number) => (count === 1 ? '1 già importata' : `${count} già importate`),
    toCheck: (count: number) => (count === 1 ? '1 da controllare' : `${count} da controllare`),
    skipped: (count: number) =>
      count === 1
        ? '1 riga del file non è stata letta (data o importo non validi).'
        : `${count} righe del file non sono state lette (data o importo non validi).`,
    netTotal: 'Effetto sul conto',
    include: 'Importa',
    amount: 'Importo (con segno)',
    amountHint: 'Negativo per le uscite.',
    category: 'Categoria',
    line: (line: number) => `Riga ${line} del file`,
    investment: (type: 'buy' | 'sell', quantity: string) =>
      `${type === 'buy' ? 'Acquisto' : 'Vendita'} · ${quantity} quote`,
    transferOption: 'Giroconto tra i miei conti',
    transferNote: 'Giroconto tra i tuoi conti: non conta come entrata o spesa.',
    investmentNote: 'Registrato negli Investimenti e come giroconto dal conto.',
    learn: 'Ricorda per i prossimi estratti',
    learnPattern: 'Se la descrizione contiene',
    learnFullText:
      'La descrizione non ha parole distintive: la regola usa il testo completo. Accorcialo se cambia da un estratto all’altro.',
    badges: {
      duplicate: 'Già importato',
      not_completed: 'Non completato',
      other_currency: 'Valuta diversa',
      unknown_type: 'Tipo non riconosciuto',
      unclear_direction: 'Acquisto/vendita poco chiari',
      zero_amount: 'Importo zero',
      informational: 'Solo informativa',
    },
    rowIssues: {
      amount: 'Importo non valido.',
      date: 'Data non valida.',
      account: 'Conto non valido.',
      currency: 'Valuta non supportata.',
      currency_mismatch: 'Valuta diversa dal conto.',
      fx_rate: 'Cambio non disponibile.',
      before_opening: 'Data precedente al saldo iniziale del conto.',
      category: 'Categoria non adatta a questo tipo di movimento.',
      transfer: 'Giroconto non valido.',
      same_account: 'Conti uguali.',
      asset: 'Titolo non trovato.',
      type: 'Tipo di operazione non valido.',
      quantity: 'Quantità non valida.',
      unit_price: 'Prezzo non valido.',
      fees: 'Commissioni non valide.',
      insufficient: 'Vendita di più quote di quelle possedute.',
      name: 'Nome del titolo mancante.',
      name_taken: 'Esiste già un titolo con questo nome.',
      isin: 'ISIN non valido.',
      asset_class: 'Tipo di asset non valido.',
      transfer_category: 'Manca la categoria “Trasferimento”: creala in Impostazioni.',
    },
    balance: {
      title: 'Saldo del conto',
      summaryNeeded: 'Indica il saldo del conto (consigliato)',
      summaryOptional: 'Modifica il saldo (facoltativo)',
      modeLabel: 'Quale saldo conosci?',
      modes: { start: 'Saldo a inizio estratto', end: 'Saldo a fine estratto' },
      labelStart: 'Saldo del conto prima del primo movimento dell’estratto',
      hintStart:
        'Serve solo la prima volta: l’app parte da questo saldo, somma i movimenti e ti dice il risultato. Dai prossimi estratti il saldo prosegue da solo.',
      hintContinues:
        'Facoltativo: senza, il saldo prosegue da quello degli estratti precedenti sommando i movimenti.',
      label: 'Saldo a fine estratto (facoltativo)',
      hintFromFile: 'Letto dal file: puoi correggerlo.',
      hintManual:
        'Scrivi il saldo che risulta alla fine dell’estratto: l’app ricava da sola il saldo iniziale del conto e lo tiene aggiornato a ogni estratto.',
      invalid: 'Saldo non valido (esempio: 1.234,56).',
      backdated: (date: string) =>
        `L’estratto ha movimenti precedenti all’apertura del conto: l’apertura passa al ${date}.`,
      after: (amount: string) => `Dopo l’importazione il saldo del conto sarà ${amount}.`,
      matches: 'Il saldo torna con i movimenti già registrati.',
      mismatch: (difference: string) =>
        `Il saldo dell’estratto differisce di ${difference} da quello calcolato dai movimenti già registrati: forse manca un estratto o qualche movimento, oppure il saldo iniziale era stato impostato a mano. Confermando, il saldo si riallinea comunque all’estratto.`,
      openingDerived: (opening: string) => `Saldo iniziale del conto ricavato: ${opening}.`,
      notAnchored:
        'Senza saldo a fine estratto, il saldo del conto cambia solo della somma dei movimenti importati.',
    },
    fixRows: (count: number) =>
      count === 1
        ? 'C’è 1 riga da correggere (o togliere dall’importazione). Nulla è stato salvato.'
        : `Ci sono ${count} righe da correggere (o togliere dall’importazione). Nulla è stato salvato.`,
    confirmBalanceOnly: 'Aggiorna solo il saldo',
    nothingSelected: 'Nessuna riga selezionata da importare.',
    confirm: (count: number) => `Importa ${count} ${count === 1 ? 'riga' : 'righe'}`,
    done: (transactions: number, trades: number) =>
      trades > 0
        ? `Importati ${transactions} movimenti e ${trades} operazioni di investimento.`
        : `Importati ${transactions} movimenti.`,
    planIssues: {
      account: 'Conto non trovato.',
      currency:
        'Per ora l’import funziona solo per conti in euro: questo conto è in un’altra valuta.',
    },
    history: {
      title: 'Importazioni precedenti',
      count: (n: number) => (n === 1 ? '1 importazione' : `${n} importazioni`),
      search: 'Cerca per file, conto o data',
      noMatch: 'Nessuna importazione corrisponde alla ricerca.',
      empty: 'Nessuna importazione ancora.',
      item: (rows: number, date: string) => `${rows} ${rows === 1 ? 'riga' : 'righe'} · ${date}`,
      undo: 'Annulla importazione',
      confirm: (filename: string, transactions: number, operations: number, noRecord: boolean) =>
        `Annullare l’importazione di “${filename}”? Verranno eliminati ${transactions} ${
          transactions === 1 ? 'movimento' : 'movimenti'
        }${
          operations > 0
            ? ` e ${operations} ${operations === 1 ? 'operazione' : 'operazioni'} di investimento`
            : ''
        }, anche se nel frattempo li hai modificati. ${
          noRecord
            ? 'Di questa importazione non è registrato lo stato precedente del conto: il saldo iniziale resterà com’è e andrà controllato.'
            : 'L’apertura e il saldo iniziale del conto torneranno com’erano prima.'
        }`,
      issues: {
        not_found: 'Importazione non trovata: ricarica i dati.',
        not_latest:
          'Per ripristinare il saldo, annulla prima le importazioni più recenti di questo conto.',
        holdings:
          'Non si può annullare: delle vendite successive rimarrebbero senza le quote acquistate in questa importazione.',
      },
      done: (transactions: number, restored: boolean, noRecord: boolean) =>
        `Importazione annullata: eliminati ${transactions} ${transactions === 1 ? 'movimento' : 'movimenti'}.${
          restored ? ' Saldo del conto ripristinato.' : ''
        }${noRecord ? ' Controlla il saldo iniziale del conto.' : ''}`,
    },
    back: 'Cambia conto o file',
  },

  errors: {
    missingScriptUrl: 'Indirizzo dello script mancante: imposta VITE_SCRIPT_URL in .env.local.',
    badScriptUrl:
      'L’indirizzo dello script non è valido: deve iniziare con https://script.google.com/macros/s/.',
    noKey: 'Inserisci prima la chiave segreta.',
    keyStorage: 'Impossibile salvare la chiave su questo dispositivo.',
    network:
      'Impossibile raggiungere lo script. Controlla la connessione, l’indirizzo e che l’accesso della distribuzione sia “Chiunque”.',
    unknown: 'Errore imprevisto.',
    badResponse:
      'Risposta non valida dallo script: controlla l’indirizzo e che l’accesso sia “Chiunque”.',
    script: {
      unauthorized: 'Chiave non valida.',
      not_configured: 'Lo script non ha una chiave: aggiungi la proprietà SECRET.',
      schema: 'La struttura del foglio non è quella attesa: non è stato scritto nulla.',
      missing_tab: 'Scheda non trovata: prepara prima il foglio di prova.',
      busy: 'Il foglio è occupato: riprova tra poco.',
      bad_request: 'Richiesta non valida.',
      use_post: 'Richiesta non valida.',
      server: 'Errore dello script: riprova.',
      no_key: 'Inserisci prima la chiave segreta.',
      fx_unavailable:
        'Servizio dei cambi non raggiungibile. Riprova tra poco, oppure usa un conto in euro.',
      not_found: 'Elemento da modificare non trovato nel foglio: ricarica i dati.',
      duplicate_id: 'Elemento già presente nel foglio: ricarica i dati.',
    },
    data: {
      notLoaded: 'I dati non sono stati ancora letti e controllati: nessuna scrittura eseguita.',
      invalid: (count: number, table: string, row: number, columns: string) =>
        `I dati nel foglio non sono validi (${count} ${count === 1 ? 'riga' : 'righe'}). ` +
        `Primo problema: scheda "${table}", riga ${row}, colonna ${columns}. Nessuna scrittura eseguita.`,
      duplicateIds: (table: string) =>
        `Nella scheda "${table}" ci sono righe con lo stesso id: correggi il foglio a mano.`,
      unsupportedVersion: 'Il foglio usa una versione dello schema non supportata da questa app.',
      invalidWrite: (table: string, columns: string) =>
        `Dati da salvare non validi (scheda "${table}", colonna ${columns}): nulla è stato scritto.`,
    },
    import: {
      notXlsx: 'Il file non è un Excel (.xlsx) valido.',
      noSheet: 'Nel file Excel non c’è nessun foglio da leggere.',
      tooBig: 'Il file è troppo grande per essere letto.',
      unsupportedCompression: 'Il file Excel usa una compressione non supportata.',
      noDecompression:
        'Questo browser non può aprire i file Excel: aggiorna il sistema (iOS 16.4 o successivo) oppure usa un file CSV.',
      notText: 'Il file non è un testo CSV leggibile.',
      empty: 'Il file è vuoto: nessuna riga da importare.',
      missingColumns: (columns: string, format: string) =>
        `Nel file mancano le colonne: ${columns}. Hai scelto il formato giusto (${format}) per questo conto?`,
      noRows: 'Nel file non ci sono righe di movimenti da importare.',
      generic: 'Non sono riuscito a leggere il file. Controlla che sia l’estratto conto giusto.',
    },
    scriptOther: (code: string) => `Errore dello script (${code}).`,
    fxOutdated:
      'Per usare conti in valuta estera serve la versione 3 dello script: incolla l’ultimo Code.gs, autorizza l’accesso a servizi esterni e modifica la distribuzione con “Nuova versione”.',
    scriptOutdated: (found: number, required: number) =>
      `Lo script del foglio risponde con la versione ${found}, ma ne serve almeno la ${required}. ` +
      'Controlla che l’indirizzo dello script (VITE_SCRIPT_URL, anche nella variabile di GitHub) sia quello della distribuzione aggiornata. ' +
      'In Apps Script incolla l’ultimo Code.gs e, in Distribuisci > Gestisci distribuzioni, modifica la distribuzione esistente scegliendo “Nuova versione”: ' +
      'se ne crei una nuova l’indirizzo cambia.',
    http: {
      429: 'Quota di Google superata: riprova tra poco.',
      server: 'Il servizio Google non risponde correttamente: riprova.',
      other: (status: number) => `Richiesta rifiutata (HTTP ${status}).`,
    },
  },
} as const;
