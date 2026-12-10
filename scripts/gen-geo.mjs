/* Builds public/geo/<ISO>.json (states and their cities) for the countries offered on the agreement form.
   Run: node scripts/gen-geo.mjs   Source: the country-state-city package (dev dependency). */
import { Country, State, City } from 'country-state-city'
import fs from 'node:fs'

const NAMES = JSON.parse(fs.readFileSync('lib/agreement/geo-iso.json', 'utf8'))
const uniq = (a) => [...new Set(a)].sort((x, y) => x.localeCompare(y))
let total = 0
for (const [name, iso] of Object.entries(NAMES)) {
  if (!Country.getCountryByCode(iso)) { console.error('missing country', name, iso); continue }
  const states = State.getStatesOfCountry(iso)
  const out = {}
  if (states.length) {
    out.s = states.map((s) => ({ n: s.name, c: uniq(City.getCitiesOfState(iso, s.isoCode).map((c) => c.name)) })).sort((a, b) => a.n.localeCompare(b.n))
  } else {
    out.s = []
    out.c = uniq(City.getCitiesOfCountry(iso).map((c) => c.name))
  }
  fs.writeFileSync(`public/geo/${iso}.json`, JSON.stringify(out))
  total += JSON.stringify(out).length
}
console.log('countries', Object.keys(NAMES).length, 'bytes', total)
