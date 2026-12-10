import iso from './geo-iso.json'

export interface Geo { s: { n: string; c: string[] }[]; c?: string[] }
export const geoIso = (country: string): string | undefined => (iso as Record<string, string>)[country]

/* What each country calls its postal code, and its first-level region. Defaults cover the rest. */
export function zipLabel(country: string): string {
  if (country === 'United States') return 'ZIP code'
  if (country === 'India') return 'PIN code'
  if (['United Kingdom', 'Ireland', 'Australia', 'New Zealand'].includes(country)) return 'Postcode'
  if (country === 'Brazil') return 'CEP (postal code)'
  return 'Postal code'
}
export function stateLabel(country: string): string {
  if (country === 'Canada') return 'Province'
  if (['United Kingdom', 'Ireland'].includes(country)) return 'County'
  if (country === 'New Zealand') return 'Region'
  if (['United States', 'India', 'Australia', 'Mexico', 'Brazil', 'Venezuela'].includes(country)) return 'State'
  return 'State, province or region'
}
