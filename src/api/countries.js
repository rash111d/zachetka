import { cachedJson } from './cache'
export const loadCountries = () => cachedJson('countries', 'https://cdn.jsdelivr.net/npm/world-countries@5.1.0/countries.json', Infinity)
export const getCountry = (countries, cca3) => countries.find(c => c.cca3 === cca3)
export const countryName = c => c?.translations?.rus?.common || c?.name?.common || c?.cca3
