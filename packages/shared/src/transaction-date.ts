/** Date-only records use the beginning of the selected India calendar day as an
 * ordering anchor, not a claimed execution time. Equal anchors retain ledger sequence.
 * Legacy exact instants are never migrated. FX retains the exchange day at that anchor. */
export function indiaTransactionDate(date: string, exchange: 'NSE' | 'BSE' | 'US' | 'CRYPTO') {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const midnight = new Date(date + 'T00:00:00.000+05:30');
  if (
    !Number.isFinite(midnight.getTime()) ||
    new Date(date + 'T00:00:00.000Z').toISOString().slice(0, 10) !== date
  )
    return null;
  const tradingDate = new Intl.DateTimeFormat('en-CA', {
    timeZone:
      exchange === 'NSE' || exchange === 'BSE'
        ? 'Asia/Kolkata'
        : exchange === 'US'
          ? 'America/New_York'
          : 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(midnight);
  return { indiaDate: date, effectiveAt: midnight.toISOString(), tradingDate };
}
