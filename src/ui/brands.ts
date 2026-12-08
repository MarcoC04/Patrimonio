import coopvoce from '../assets/brands/coopvoce.svg';
import ebay from '../assets/brands/ebay.svg';
import eldorado from '../assets/brands/eldorado.png';
import g2a from '../assets/brands/g2a.svg';
import traderepublic from '../assets/brands/traderepublic.png';
import verymobile from '../assets/brands/verymobile.svg';
import {
  siAirbnb,
  siAlibabadotcom,
  siAlipay,
  siAliexpress,
  siApple,
  siApplemusic,
  siApplepay,
  siBinance,
  siBookingdotcom,
  siBurgerking,
  siCarrefour,
  siCloudflare,
  siCoinbase,
  siDazn,
  siDigitalocean,
  siDiscord,
  siDropbox,
  siEasyjet,
  siEpicgames,
  siFacebook,
  siFineco,
  siGithub,
  siGodaddy,
  siGoogle,
  siGooglecloud,
  siGoogledrive,
  siGooglegemini,
  siGooglemaps,
  siGooglepay,
  siHbo,
  siHetzner,
  siIkea,
  siInstagram,
  siKfc,
  siKlarna,
  siLidl,
  siLufthansa,
  siMcdonalds,
  siN26,
  siNamecheap,
  siNetflix,
  siNike,
  siNotion,
  siParamountplus,
  siPaypal,
  siPlaystation,
  siRevolut,
  siRyanair,
  siSamsung,
  siShell,
  siShopify,
  siSky,
  siSpotify,
  siStarbucks,
  siSteam,
  siStripe,
  siTelegram,
  siTesla,
  siTiktok,
  siTradingview,
  siTwitch,
  siUber,
  siVercel,
  siVinted,
  siVodafone,
  siWhatsapp,
  siWise,
  siWizzair,
  siX,
  siYoutube,
  siZalando,
  siZoom,
  siClaude,
  type SimpleIcon,
} from 'simple-icons';

export interface Brand {
  name: string;
  /** Colore del marchio (#rrggbb). */
  color: string;
  /** Logo monocromatico (tracciato SVG 24x24) incluso nell'app. */
  icon?: { path: string };
  /** Logo a colori (file incluso nell'app), mostrato su fondo bianco. */
  image?: string;
  /** L'immagine riempie tutto il cerchio (icona quadrata): niente sfondo bianco né margini. */
  fill?: boolean;
}

interface Entry {
  /** Parole (in minuscolo, senza accenti) che iniziano una parola nella descrizione del movimento. */
  keywords: readonly string[];
  name: string;
  color: string;
  icon?: SimpleIcon;
  /** Tracciato SVG 24x24 disegnato a mano, per i marchi senza logo nella libreria. */
  path?: string;
  image?: string;
  fill?: boolean;
}

/**
 * Aziende riconosciute dalla descrizione di un movimento. Tutto locale: i loghi sono dentro
 * l'app (libreria simple-icons) e nessun nome di negozio esce mai dal dispositivo. L'ordine conta:
 * vince la prima voce che corrisponde, quindi le più specifiche stanno prima ("google cloud"
 * prima di "google").
 */
const ENTRIES: readonly Entry[] = [
  {
    keywords: ['facebk', 'facebook', 'fb ads', 'meta platforms'],
    name: 'Facebook',
    color: '#0866ff',
    icon: siFacebook,
  },
  { keywords: ['instagram'], name: 'Instagram', color: '#e4405f', icon: siInstagram },
  { keywords: ['whatsapp'], name: 'WhatsApp', color: '#25d366', icon: siWhatsapp },
  { keywords: ['google cloud'], name: 'Google Cloud', color: '#4285f4', icon: siGooglecloud },
  { keywords: ['google gemini', 'gemini'], name: 'Gemini', color: '#8e75b2', icon: siGooglegemini },
  {
    keywords: ['google drive', 'google one', 'google storage'],
    name: 'Google Drive',
    color: '#4285f4',
    icon: siGoogledrive,
  },
  { keywords: ['google maps'], name: 'Google Maps', color: '#4285f4', icon: siGooglemaps },
  { keywords: ['google pay'], name: 'Google Pay', color: '#4285f4', icon: siGooglepay },
  { keywords: ['youtube'], name: 'YouTube', color: '#ff0000', icon: siYoutube },
  { keywords: ['google'], name: 'Google', color: '#4285f4', icon: siGoogle },
  { keywords: ['claude', 'anthropic'], name: 'Claude', color: '#d97757', icon: siClaude },
  { keywords: ['apple pay'], name: 'Apple Pay', color: '#a2aaad', icon: siApplepay },
  { keywords: ['apple music'], name: 'Apple Music', color: '#fa243c', icon: siApplemusic },
  { keywords: ['apple', 'itunes'], name: 'Apple', color: '#a2aaad', icon: siApple },
  { keywords: ['shopify'], name: 'Shopify', color: '#7ab55c', icon: siShopify },
  { keywords: ['stripe'], name: 'Stripe', color: '#635bff', icon: siStripe },
  { keywords: ['paypal'], name: 'PayPal', color: '#0070e0', icon: siPaypal },
  { keywords: ['ebay'], name: 'eBay', color: '#e53238', image: ebay },
  { keywords: ['g2a'], name: 'G2A', color: '#f05f00', image: g2a },
  {
    keywords: ['kinguin'],
    name: 'Kinguin',
    color: '#f5a800',
    path: 'M2.5 18.5 1.5 7l5.6 4.6L12 4.5l4.9 7.1L22.5 7l-1 11.5ZM3 20h18v1.8H3Z',
  },
  { keywords: ['eldorado'], name: 'Eldorado', color: '#fdb614', image: eldorado, fill: true },
  // Acquisti di ETF e fondi (es. "MSCI World"): barre in crescita, nel blu di un indice azionario
  {
    keywords: ['msci', 'ishares', 'vanguard', 'xtrackers', 'amundi', 'etf'],
    name: 'MSCI',
    color: '#1d5fd1',
    path: 'M3 21h18v-1.8H3Zm1.5-3.6h3.6v-6H4.5Zm5.7 0h3.6V7.8h-3.6Zm5.7 0h3.6V3.6h-3.6Z',
  },
  { keywords: ['alipay', 'ant group'], name: 'Alipay', color: '#1677ff', icon: siAlipay },
  {
    keywords: ['trade republic', 'traderepublic'],
    name: 'Trade Republic',
    color: '#000000',
    image: traderepublic,
    fill: true,
  },
  { keywords: ['coopvoce', 'coop voce'], name: 'CoopVoce', color: '#e2001a', image: coopvoce },
  {
    keywords: ['very mobile', 'verymobile'],
    name: 'Very Mobile',
    color: '#0c9a3b',
    image: verymobile,
  },
  { keywords: ['amazon', 'amzn'], name: 'Amazon', color: '#ff9900' },
  { keywords: ['alibaba'], name: 'Alibaba', color: '#ff6a00', icon: siAlibabadotcom },
  { keywords: ['aliexpress'], name: 'AliExpress', color: '#e62e04', icon: siAliexpress },
  { keywords: ['zalando'], name: 'Zalando', color: '#ff6900', icon: siZalando },
  // MangoPay è il servizio di pagamento che compare negli estratti conto di Vinted
  { keywords: ['vinted', 'mangopay'], name: 'Vinted', color: '#09b1ba', icon: siVinted },
  { keywords: ['netflix'], name: 'Netflix', color: '#e50914', icon: siNetflix },
  { keywords: ['spotify'], name: 'Spotify', color: '#1ed760', icon: siSpotify },
  { keywords: ['dazn'], name: 'DAZN', color: '#f8f8f5', icon: siDazn },
  { keywords: ['hbo', 'max.com'], name: 'HBO Max', color: '#5822b4', icon: siHbo },
  { keywords: ['paramount'], name: 'Paramount+', color: '#0064ff', icon: siParamountplus },
  { keywords: ['sky'], name: 'Sky', color: '#0072c9', icon: siSky },
  { keywords: ['twitch'], name: 'Twitch', color: '#9146ff', icon: siTwitch },
  { keywords: ['discord'], name: 'Discord', color: '#5865f2', icon: siDiscord },
  { keywords: ['telegram'], name: 'Telegram', color: '#26a5e4', icon: siTelegram },
  { keywords: ['tiktok'], name: 'TikTok', color: '#ff0050', icon: siTiktok },
  { keywords: ['steam'], name: 'Steam', color: '#66c0f4', icon: siSteam },
  { keywords: ['epic games'], name: 'Epic Games', color: '#9da3ad', icon: siEpicgames },
  { keywords: ['playstation'], name: 'PlayStation', color: '#0070d1', icon: siPlaystation },
  { keywords: ['github'], name: 'GitHub', color: '#8b949e', icon: siGithub },
  { keywords: ['cloudflare'], name: 'Cloudflare', color: '#f38020', icon: siCloudflare },
  { keywords: ['vercel'], name: 'Vercel', color: '#9ca3af', icon: siVercel },
  {
    keywords: ['digitalocean', 'digital ocean'],
    name: 'DigitalOcean',
    color: '#0080ff',
    icon: siDigitalocean,
  },
  { keywords: ['hetzner'], name: 'Hetzner', color: '#d50c2d', icon: siHetzner },
  { keywords: ['namecheap'], name: 'Namecheap', color: '#de3723', icon: siNamecheap },
  { keywords: ['godaddy'], name: 'GoDaddy', color: '#1bdbdb', icon: siGodaddy },
  { keywords: ['dropbox'], name: 'Dropbox', color: '#0061ff', icon: siDropbox },
  { keywords: ['notion'], name: 'Notion', color: '#9ca3af', icon: siNotion },
  { keywords: ['zoom'], name: 'Zoom', color: '#0b5cff', icon: siZoom },
  { keywords: ['tradingview'], name: 'TradingView', color: '#2962ff', icon: siTradingview },
  { keywords: ['openai', 'chatgpt'], name: 'OpenAI', color: '#10a37f' },
  { keywords: ['microsoft', 'msft'], name: 'Microsoft', color: '#00a4ef' },
  { keywords: ['adobe'], name: 'Adobe', color: '#fa0f00' },
  { keywords: ['revolut'], name: 'Revolut', color: '#9ca3af', icon: siRevolut },
  { keywords: ['fineco'], name: 'Fineco', color: '#0c79a8', icon: siFineco },
  { keywords: ['n26'], name: 'N26', color: '#36a18b', icon: siN26 },
  { keywords: ['wise'], name: 'Wise', color: '#9fe870', icon: siWise },
  { keywords: ['klarna'], name: 'Klarna', color: '#ffb3c7', icon: siKlarna },
  { keywords: ['coinbase'], name: 'Coinbase', color: '#0052ff', icon: siCoinbase },
  { keywords: ['binance'], name: 'Binance', color: '#f0b90b', icon: siBinance },
  { keywords: ['uber'], name: 'Uber', color: '#9ca3af', icon: siUber },
  { keywords: ['airbnb'], name: 'Airbnb', color: '#ff5a5f', icon: siAirbnb },
  {
    keywords: ['booking.com', 'booking com'],
    name: 'Booking.com',
    color: '#0057b8',
    icon: siBookingdotcom,
  },
  { keywords: ['ryanair'], name: 'Ryanair', color: '#073590', icon: siRyanair },
  { keywords: ['easyjet'], name: 'easyJet', color: '#ff6600', icon: siEasyjet },
  { keywords: ['wizz'], name: 'Wizz Air', color: '#c6007e', icon: siWizzair },
  { keywords: ['lufthansa'], name: 'Lufthansa', color: '#05164d', icon: siLufthansa },
  { keywords: ['mcdonald'], name: 'McDonald’s', color: '#ffc72c', icon: siMcdonalds },
  { keywords: ['burger king'], name: 'Burger King', color: '#d62300', icon: siBurgerking },
  { keywords: ['kfc'], name: 'KFC', color: '#f40027', icon: siKfc },
  { keywords: ['starbucks'], name: 'Starbucks', color: '#00704a', icon: siStarbucks },
  { keywords: ['lidl'], name: 'Lidl', color: '#0050aa', icon: siLidl },
  { keywords: ['carrefour'], name: 'Carrefour', color: '#004e9f', icon: siCarrefour },
  { keywords: ['ikea'], name: 'IKEA', color: '#0058a3', icon: siIkea },
  { keywords: ['nike'], name: 'Nike', color: '#9ca3af', icon: siNike },
  { keywords: ['samsung'], name: 'Samsung', color: '#1428a0', icon: siSamsung },
  { keywords: ['vodafone'], name: 'Vodafone', color: '#e60000', icon: siVodafone },
  { keywords: ['tesla'], name: 'Tesla', color: '#cc0000', icon: siTesla },
  { keywords: ['shell'], name: 'Shell', color: '#ffd500', icon: siShell },
  { keywords: ['x corp', 'twitter'], name: 'X', color: '#9ca3af', icon: siX },
];

/** Minuscolo, senza accenti, con punteggiatura e asterischi ridotti a spazi. */
function normalize(text: string): string {
  return ` ${text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9.+]+/g, ' ')} `;
}

/** Normalizza una parola chiave nello stesso modo (il punto resta: "booking.com"). */
const KEYWORDS: readonly { word: string; entry: Entry }[] = ENTRIES.flatMap((entry) =>
  entry.keywords.map((word) => ({
    word: ` ${word
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9.+ ]+/g, ' ')
      .trimEnd()}`,
    entry,
  })),
);

const cache = new Map<string, Brand | null>();

/**
 * L'azienda riconosciuta nella descrizione di un movimento, o `null`. La parola chiave deve
 * iniziare una parola ("facebk *ads" sì, "defacebook" no).
 */
export function brandFor(description: string): Brand | null {
  const hit = cache.get(description);
  if (hit !== undefined) return hit;
  const text = normalize(description);
  const found = KEYWORDS.find(({ word }) => text.includes(word));
  const brand: Brand | null = found
    ? {
        name: found.entry.name,
        color: found.entry.color,
        ...(found.entry.icon ? { icon: { path: found.entry.icon.path } } : {}),
        ...(found.entry.path ? { icon: { path: found.entry.path } } : {}),
        ...(found.entry.image ? { image: found.entry.image } : {}),
        ...(found.entry.fill ? { fill: true } : {}),
      }
    : null;
  if (cache.size > 2000) cache.clear();
  cache.set(description, brand);
  return brand;
}

/**
 * Logo di un conto: dal nome del conto o, se non basta, dalla banca scritta nel conto
 * ("Fineco", "Revolut", "Trade Republic"). `null` se non è una banca nota.
 */
export function brandForAccount(account: {
  name: string;
  institution?: string | null;
}): Brand | null {
  return brandFor(account.name) ?? (account.institution ? brandFor(account.institution) : null);
}
