import type { FlightOffer } from '@/types/duffel'

/** Formats a plain EUR amount in German locale, e.g. "1.200 €". */
export function formatEuro(amount: number): string {
  return `${amount.toLocaleString('de-DE')} €`
}

/** Formats a Duffel-style offer price ("249.00", "EUR") in German locale, e.g. "249,00 €". */
export function formatOfferPrice(amount: string, currency: string): string {
  const value = Number(amount)
  if (Number.isNaN(value)) return `${amount} ${currency}`
  try {
    return new Intl.NumberFormat('de-DE', { style: 'currency', currency }).format(value)
  } catch {
    // Intl.NumberFormat throws a RangeError for a missing/invalid ISO-4217
    // currency code (e.g. an empty string from a Duffel response without
    // one) — fall back to the raw values instead of crashing the render.
    return `${amount} ${currency}`
  }
}

/** Formats a rating value to one decimal in German locale, e.g. 4.567 -> "4,6". */
export function formatRating(rating: number): string {
  return rating.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

/** Formats an ISO-8601 timestamp as a "HH:MM" local time, e.g. for flight/train offers. */
export function formatTime(isoString: string): string {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
}

/** Summarizes a selected flight offer (airline, route, price) for display outside the search results, e.g. on the Reiseplan. */
export function summarizeFlightOffer(offer: FlightOffer): string {
  const slice = offer.slices[0]
  const carrier = slice?.segments[0]?.carrierName || 'Fluggesellschaft unbekannt'
  const origin = (slice && (slice.originName || slice.originIata)) || '—'
  const destination = (slice && (slice.destinationName || slice.destinationIata)) || '—'
  const price = formatOfferPrice(offer.totalAmount, offer.totalCurrency)
  return `${carrier} · ${origin} → ${destination} · ${price}`
}

/** Formats an ISO-8601 duration ("PT3H15M", "P1D") as "3h 15min"/"24h", e.g. for flight/train offers. */
export function formatDuration(isoDuration: string): string {
  if (!isoDuration) return '—'
  const match = /P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?/.exec(isoDuration)
  if (!match) return isoDuration
  const [, days, hours, minutes] = match
  const totalHours = Number(days || 0) * 24 + Number(hours || 0)
  const totalMinutes = Number(minutes || 0)
  return [totalHours && `${totalHours}h`, totalMinutes > 0 && `${totalMinutes}min`].filter(Boolean).join(' ') || '—'
}
