import { Instrument } from '@folio/shared';
const files = ['nasdaqlisted', 'otherlisted'] as const;
type FileKind = (typeof files)[number];
export function parseListings(text: string, file: FileKind) {
  const lines = text.trim().split(/\r?\n/);
  const header = lines.shift(),
    stamp = lines.pop()?.match(/^File Creation Time:\s*(\d{2})(\d{2})(\d{4})/);
  const nasdaq = file === 'nasdaqlisted';
  if (
    !stamp ||
    header !==
      (nasdaq
        ? 'Symbol|Security Name|Market Category|Test Issue|Financial Status|Round Lot Size|ETF|NextShares'
        : 'ACT Symbol|Security Name|Exchange|CQS Symbol|ETF|Round Lot Size|Test Issue|NASDAQ Symbol')
  )
    throw Error('Invalid symbol directory');
  const date = stamp[3] + '-' + stamp[1] + '-' + stamp[2];
  const listings: Instrument[] = [];
  for (const line of lines) {
    const fields = line.split('|'),
      [symbol, name, market] = fields;
    const etf = fields[nasdaq ? 6 : 4];
    if (
      fields.length !== 8 ||
      !symbol ||
      !/^[A-Z]{1,6}(?:\.[A-Z])?$/.test(symbol) ||
      !name ||
      !market ||
      !['Y', 'N'].includes(etf ?? '') ||
      fields[nasdaq ? 3 : 6] !== 'N' ||
      (nasdaq && (fields[4] !== 'N' || fields[7] !== 'N')) ||
      (!nasdaq && !['N', 'P', 'A', 'Z', 'V'].includes(market))
    )
      continue;
    if (
      etf === 'N' &&
      (!/\b(common stock|common shares|ordinary shares|class [ab] stock)\b/i.test(name) ||
        /\b(warrants?|rights?|units?|preferred|notes?|depositary)\b/i.test(name))
    )
      continue;
    const item = Instrument.safeParse({
      id: symbol + ':US',
      symbol,
      name: name.replace(/\s+/g, ' ').trim(),
      exchange: 'US',
      currency: 'USD',
      assetClass: etf === 'Y' ? 'etf' : 'equity',
      sector: 'Unknown',
      provider: 'nasdaq',
      providerId: symbol,
      metadataSource: 'Nasdaq Trader · ' + file + ' · ' + date + ' · ' + market,
    });
    if (item.success) listings.push(item.data);
  }
  return listings;
}
async function read(file: FileKind) {
  const response = await fetch('https://www.nasdaqtrader.com/dynamic/SymDir/' + file + '.txt', {
    signal: AbortSignal.timeout(4200),
    redirect: 'error',
  });
  if (!response.ok || !response.body) throw Error('Directory unavailable');
  const reader = response.body.getReader(),
    chunks: Buffer[] = [];
  let size = 0;
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      size += result.value.length;
      if (size > 2000000) throw Error('Oversized directory');
      chunks.push(Buffer.from(result.value));
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const items = parseListings(Buffer.concat(chunks).toString('utf8'), file);
  if (!items.length) throw Error('Empty directory');
  return items;
}
let cache: { expires: number; data: Promise<Instrument[]> } | undefined;
export async function searchUS(query: string) {
  const raw = query.trim().toUpperCase();
  if (!raw || /:(NSE|BSE|CRYPTO)$/.test(raw)) return [];
  if (!cache || cache.expires < Date.now()) {
    cache = {
      expires: Date.now() + 6 * 3600000,
      data: Promise.allSettled(files.map(read)).then((results) => {
        const rows = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
        if (results.some((r) => r.status === 'rejected') && cache)
          cache.expires = Date.now() + 60000;
        if (!rows.length) throw Error('No listings available');
        const unique = new Map<string, Instrument | null>();
        for (const i of rows) unique.set(i.id, unique.has(i.id) ? null : i);
        return [...unique.values()].filter((i): i is Instrument => !!i);
      }),
    };
  }
  const terms = raw.split(/\s+/);
  const rank = (i: Instrument) =>
    i.symbol === raw || i.id === raw
      ? 0
      : i.symbol.startsWith(raw)
        ? 1
        : i.name.toUpperCase().startsWith(raw)
          ? 2
          : 3;
  return (await cache.data)
    .filter((i) => terms.every((t) => (i.id + ' ' + i.name.toUpperCase() + ' USD').includes(t)))
    .sort((a, b) => rank(a) - rank(b) || a.symbol.localeCompare(b.symbol))
    .slice(0, 20);
}
