import countries from "i18n-iso-countries";
import enLocale from "i18n-iso-countries/langs/en.json";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import worldAtlas from "world-atlas/countries-110m.json";
import type { CountryFeature, GeoPoint, WorldRegion } from "@/types/news";

countries.registerLocale(enLocale);

export type RegionName = Exclude<WorldRegion, "Global">;

export interface LocationMatch {
  countryName: string;
  countryCode: string;
  region: RegionName;
  lat: number;
  lng: number;
}

export const REGION_VIEWPORTS: Record<
  WorldRegion,
  { lat: number; lng: number; altitude: number }
> = {
  Global: { lat: 20, lng: 12, altitude: 2.25 },
  Africa: { lat: 5, lng: 20, altitude: 1.75 },
  Americas: { lat: 14, lng: -78, altitude: 1.9 },
  "Asia-Pacific": { lat: 22, lng: 108, altitude: 1.85 },
  Europe: { lat: 50, lng: 12, altitude: 1.45 },
  "Middle East": { lat: 27, lng: 45, altitude: 1.45 },
};

const SPECIAL_COUNTRIES: Record<
  string,
  { iso2: string; iso3: string; name: string; region: RegionName }
> = {
  "-99": { iso2: "XK", iso3: "XKX", name: "Kosovo", region: "Europe" },
  "158": { iso2: "TW", iso3: "TWN", name: "Taiwan", region: "Asia-Pacific" },
  "275": { iso2: "PS", iso3: "PSE", name: "Palestine", region: "Middle East" },
  "732": { iso2: "EH", iso3: "ESH", name: "Western Sahara", region: "Africa" },
  "010": { iso2: "AQ", iso3: "ATA", name: "Antarctica", region: "Asia-Pacific" },
};

const NAME_OVERRIDES: Record<string, string> = {
  "United States of America": "United States",
  "Russian Federation": "Russia",
  "Dem. Rep. Congo": "DR Congo",
  "Central African Rep.": "Central African Republic",
  "S. Sudan": "South Sudan",
  "Dominican Rep.": "Dominican Republic",
  "Bosnia and Herz.": "Bosnia and Herzegovina",
  "Eq. Guinea": "Equatorial Guinea",
  "W. Sahara": "Western Sahara",
  "Solomon Is.": "Solomon Islands",
  "Falkland Is.": "Falkland Islands",
  "Fr. S. Antarctic Lands": "French Southern Territories",
  "Côte d'Ivoire": "Ivory Coast",
  "eSwatini": "Eswatini",
  "Czechia": "Czech Republic",
  "North Macedonia": "North Macedonia",
  "Korea": "South Korea",
  "Lao PDR": "Laos",
  "Viet Nam": "Vietnam",
  "Iran (Islamic Republic of)": "Iran",
  "Syrian Arab Republic": "Syria",
  "United Republic of Tanzania": "Tanzania",
  "Venezuela (Bolivarian Republic of)": "Venezuela",
  "Bolivia (Plurinational State of)": "Bolivia",
};

const MIDDLE_EAST_ISO2 = new Set([
  "AE",
  "BH",
  "CY",
  "EG",
  "IQ",
  "IR",
  "IL",
  "JO",
  "KW",
  "LB",
  "OM",
  "PS",
  "QA",
  "SA",
  "SY",
  "TR",
  "YE",
]);

const AFRICA_ISO2 = new Set([
  "AO",
  "BF",
  "BI",
  "BJ",
  "BW",
  "CD",
  "CF",
  "CG",
  "CI",
  "CM",
  "CV",
  "DJ",
  "DZ",
  "EH",
  "ER",
  "ET",
  "GA",
  "GH",
  "GM",
  "GN",
  "GQ",
  "GW",
  "KE",
  "KM",
  "LR",
  "LS",
  "LY",
  "MA",
  "MG",
  "ML",
  "MR",
  "MU",
  "MW",
  "MZ",
  "NA",
  "NE",
  "NG",
  "RW",
  "SC",
  "SD",
  "SL",
  "SN",
  "SO",
  "SS",
  "ST",
  "SZ",
  "TD",
  "TG",
  "TN",
  "TZ",
  "UG",
  "ZA",
  "ZM",
  "ZW",
]);

const AMERICAS_ISO2 = new Set([
  "AG",
  "AR",
  "BB",
  "BO",
  "BR",
  "BS",
  "BZ",
  "CA",
  "CL",
  "CO",
  "CR",
  "CU",
  "DM",
  "DO",
  "EC",
  "FK",
  "GD",
  "GL",
  "GT",
  "GY",
  "HN",
  "HT",
  "JM",
  "KN",
  "LC",
  "MX",
  "NI",
  "PA",
  "PE",
  "PR",
  "PY",
  "SR",
  "SV",
  "TT",
  "US",
  "UY",
  "VC",
  "VE",
]);

const EUROPE_ISO2 = new Set([
  "AD",
  "AL",
  "AM",
  "AT",
  "AZ",
  "BA",
  "BE",
  "BG",
  "BY",
  "CH",
  "CZ",
  "DE",
  "DK",
  "EE",
  "ES",
  "FI",
  "FR",
  "GB",
  "GE",
  "GR",
  "HR",
  "HU",
  "IE",
  "IS",
  "IT",
  "LI",
  "LT",
  "LU",
  "LV",
  "MC",
  "MD",
  "ME",
  "MK",
  "MT",
  "NL",
  "NO",
  "PL",
  "PT",
  "RO",
  "RS",
  "RU",
  "SE",
  "SI",
  "SK",
  "SM",
  "UA",
  "VA",
  "XK",
]);

export function inferRegion(iso2: string, centroid: GeoPoint): RegionName {
  if (MIDDLE_EAST_ISO2.has(iso2)) return "Middle East";
  if (AFRICA_ISO2.has(iso2)) return "Africa";
  if (AMERICAS_ISO2.has(iso2)) return "Americas";
  if (EUROPE_ISO2.has(iso2)) return "Europe";
  if (centroid.lng < -30) return "Americas";
  if (centroid.lat > 35 && centroid.lng >= -25 && centroid.lng <= 60) return "Europe";
  if (centroid.lat >= -35 && centroid.lat <= 35 && centroid.lng >= -20 && centroid.lng <= 52) {
    return "Africa";
  }
  return "Asia-Pacific";
}

function computeRingCentroid(ring: number[][]): { lat: number; lng: number; area: number } {
  if (!ring || ring.length === 0) return { lat: 0, lng: 0, area: 0 };
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  let sumLng = 0;
  let sumLat = 0;
  for (const pt of ring) {
    const lng = pt[0] ?? 0;
    const lat = pt[1] ?? 0;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    sumLng += lng;
    sumLat += lat;
  }
  const spanLng = maxLng - minLng;
  const spanLat = maxLat - minLat;
  const area = spanLng * spanLat;
  // Handle antimeridian wrap (e.g. Russia, Fiji, USA Alaska)
  if (spanLng > 180) {
    return {
      lat: sumLat / ring.length,
      lng: minLng > 0 ? minLng : (maxLng + 360) % 360 - 180,
      area: (360 - spanLng) * spanLat,
    };
  }
  return {
    lat: sumLat / ring.length,
    lng: sumLng / ring.length,
    area,
  };
}

function computeGeometryCentroid(type: string, coordinates: unknown): GeoPoint {
  if (type === "Polygon" && Array.isArray(coordinates)) {
    const outer = coordinates[0] as number[][];
    const c = computeRingCentroid(outer);
    return { lat: Number(c.lat.toFixed(2)), lng: Number(c.lng.toFixed(2)) };
  }
  if (type === "MultiPolygon" && Array.isArray(coordinates)) {
    let best = { lat: 0, lng: 0, area: -1 };
    for (const poly of coordinates as number[][][][]) {
      if (poly[0]) {
        const c = computeRingCentroid(poly[0]);
        if (c.area > best.area) {
          best = c;
        }
      }
    }
    return { lat: Number(best.lat.toFixed(2)), lng: Number(best.lng.toFixed(2)) };
  }
  return { lat: 0, lng: 0 };
}

let cachedCountries: CountryFeature[] | null = null;

export function getCountryFeatures(): CountryFeature[] {
  if (cachedCountries) return cachedCountries;

  const topology = worldAtlas as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const geo = feature(topology, topology.objects.countries);

  const list: CountryFeature[] = [];
  for (const feat of geo.features) {
    const rawId = feat.id !== undefined ? String(feat.id) : "";
    const paddedId = rawId && rawId !== "-99" ? rawId.padStart(3, "0") : rawId;
    const special = SPECIAL_COUNTRIES[paddedId] ?? SPECIAL_COUNTRIES[rawId];

    const rawAtlasName = feat.properties?.name ?? "Unknown";
    const iso2 =
      special?.iso2 ??
      countries.numericToAlpha2(paddedId) ??
      countries.getAlpha2Code(rawAtlasName, "en") ??
      "";
    const iso3 =
      special?.iso3 ??
      (iso2 ? countries.alpha2ToAlpha3(iso2) : undefined) ??
      "";

    const isoName = iso2 ? countries.getName(iso2, "en") : undefined;
    const rawName = special?.name ?? NAME_OVERRIDES[rawAtlasName] ?? isoName ?? rawAtlasName;
    const cleanName = NAME_OVERRIDES[rawName] ?? rawName;

    if (!("coordinates" in feat.geometry)) continue;
    const coords = feat.geometry.coordinates;
    const centroid = computeGeometryCentroid(feat.geometry.type, coords);
    const region = special?.region ?? inferRegion(iso2, centroid);

    list.push({
      type: "Feature",
      id: paddedId || cleanName,
      iso2: iso2 || cleanName.slice(0, 2).toUpperCase(),
      iso3: iso3 || cleanName.slice(0, 3).toUpperCase(),
      name: cleanName,
      region,
      centroid,
      properties: { name: cleanName },
      geometry: {
        type: feat.geometry.type,
        coordinates: coords as unknown[],
      },
    });
  }

  cachedCountries = list;
  return list;
}

export function findCountryByQuery(query: string): CountryFeature | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  const all = getCountryFeatures();
  return (
    all.find((c) => c.name.toLowerCase() === q) ??
    all.find((c) => c.iso2.toLowerCase() === q) ??
    all.find((c) => c.iso3.toLowerCase() === q) ??
    all.find((c) => c.name.toLowerCase().includes(q))
  );
}

interface GeoKeywordRule {
  keywords: string[];
  match: LocationMatch;
}

const GEO_KEYWORD_RULES: GeoKeywordRule[] = [
  {
    keywords: ["nigeria", "abuja", "lagos", "nigerian", "kano"],
    match: { countryName: "Nigeria", countryCode: "NG", region: "Africa", lat: 9.08, lng: 8.68 },
  },
  {
    keywords: ["kenya", "nairobi", "mombasa", "kenyan"],
    match: { countryName: "Kenya", countryCode: "KE", region: "Africa", lat: -1.29, lng: 36.82 },
  },
  {
    keywords: ["south africa", "johannesburg", "cape town", "pretoria"],
    match: { countryName: "South Africa", countryCode: "ZA", region: "Africa", lat: -26.2, lng: 28.05 },
  },
  {
    keywords: ["ghana", "accra", "ghanaian"],
    match: { countryName: "Ghana", countryCode: "GH", region: "Africa", lat: 5.6, lng: -0.19 },
  },
  {
    keywords: ["ethiopia", "addis ababa", "ethiopian"],
    match: { countryName: "Ethiopia", countryCode: "ET", region: "Africa", lat: 9.03, lng: 38.74 },
  },
  {
    keywords: ["morocco", "rabat", "casablanca", "moroccan"],
    match: { countryName: "Morocco", countryCode: "MA", region: "Africa", lat: 33.97, lng: -6.85 },
  },
  {
    keywords: ["sudan", "khartoum", "darfur"],
    match: { countryName: "Sudan", countryCode: "SD", region: "Africa", lat: 15.5, lng: 32.56 },
  },
  {
    keywords: ["congo", "kinshasa", "goma"],
    match: { countryName: "DR Congo", countryCode: "CD", region: "Africa", lat: -4.32, lng: 15.31 },
  },
  {
    keywords: ["egypt", "cairo", "suez", "alexandria", "egyptian"],
    match: { countryName: "Egypt", countryCode: "EG", region: "Middle East", lat: 30.04, lng: 31.24 },
  },
  {
    keywords: ["united states", "u.s.", "us ", "washington", "new york", "pentagon", "white house", "california", "texas", "wall street", "federal reserve", "silicon valley"],
    match: { countryName: "United States", countryCode: "US", region: "Americas", lat: 38.91, lng: -77.04 },
  },
  {
    keywords: ["canada", "ottawa", "toronto", "vancouver", "canadian"],
    match: { countryName: "Canada", countryCode: "CA", region: "Americas", lat: 45.42, lng: -75.7 },
  },
  {
    keywords: ["mexico", "mexico city", "mexican"],
    match: { countryName: "Mexico", countryCode: "MX", region: "Americas", lat: 19.43, lng: -99.13 },
  },
  {
    keywords: ["brazil", "brasilia", "sao paulo", "rio de janeiro", "amazon", "brazilian"],
    match: { countryName: "Brazil", countryCode: "BR", region: "Americas", lat: -15.79, lng: -47.88 },
  },
  {
    keywords: ["argentina", "buenos aires", "argentine"],
    match: { countryName: "Argentina", countryCode: "AR", region: "Americas", lat: -34.6, lng: -58.38 },
  },
  {
    keywords: ["colombia", "bogota", "colombian"],
    match: { countryName: "Colombia", countryCode: "CO", region: "Americas", lat: 4.71, lng: -74.07 },
  },
  {
    keywords: ["chile", "santiago", "chilean"],
    match: { countryName: "Chile", countryCode: "CL", region: "Americas", lat: -33.45, lng: -70.67 },
  },
  {
    keywords: ["venezuela", "caracas"],
    match: { countryName: "Venezuela", countryCode: "VE", region: "Americas", lat: 10.48, lng: -66.9 },
  },
  {
    keywords: ["ukraine", "kyiv", "kiev", "kharkiv", "odesa", "ukrainian"],
    match: { countryName: "Ukraine", countryCode: "UA", region: "Europe", lat: 50.45, lng: 30.52 },
  },
  {
    keywords: ["russia", "moscow", "kremlin", "russian", "siberia"],
    match: { countryName: "Russia", countryCode: "RU", region: "Europe", lat: 55.75, lng: 37.62 },
  },
  {
    keywords: ["united kingdom", "britain", "british", "uk ", "london", "downing street", "scotland", "england"],
    match: { countryName: "United Kingdom", countryCode: "GB", region: "Europe", lat: 51.51, lng: -0.13 },
  },
  {
    keywords: ["france", "paris", "french", "macron", "marseille"],
    match: { countryName: "France", countryCode: "FR", region: "Europe", lat: 48.86, lng: 2.35 },
  },
  {
    keywords: ["germany", "berlin", "german", "frankfurt", "munich"],
    match: { countryName: "Germany", countryCode: "DE", region: "Europe", lat: 52.52, lng: 13.4 },
  },
  {
    keywords: ["italy", "rome", "milan", "italian"],
    match: { countryName: "Italy", countryCode: "IT", region: "Europe", lat: 41.9, lng: 12.5 },
  },
  {
    keywords: ["spain", "madrid", "barcelona", "spanish"],
    match: { countryName: "Spain", countryCode: "ES", region: "Europe", lat: 40.42, lng: -3.7 },
  },
  {
    keywords: ["poland", "warsaw", "polish"],
    match: { countryName: "Poland", countryCode: "PL", region: "Europe", lat: 52.23, lng: 21.01 },
  },
  {
    keywords: ["brussels", "european union", "eu ", "belgium", "nato"],
    match: { countryName: "Belgium", countryCode: "BE", region: "Europe", lat: 50.85, lng: 4.35 },
  },
  {
    keywords: ["switzerland", "geneva", "zurich", "davos"],
    match: { countryName: "Switzerland", countryCode: "CH", region: "Europe", lat: 46.95, lng: 7.45 },
  },
  {
    keywords: ["israel", "jerusalem", "tel aviv", "israeli"],
    match: { countryName: "Israel", countryCode: "IL", region: "Middle East", lat: 31.77, lng: 35.21 },
  },
  {
    keywords: ["gaza", "palestine", "palestinian", "west bank"],
    match: { countryName: "Palestine", countryCode: "PS", region: "Middle East", lat: 31.5, lng: 34.47 },
  },
  {
    keywords: ["saudi", "riyadh", "jeddah"],
    match: { countryName: "Saudi Arabia", countryCode: "SA", region: "Middle East", lat: 24.71, lng: 46.68 },
  },
  {
    keywords: ["uae", "dubai", "abu dhabi", "emirates"],
    match: { countryName: "United Arab Emirates", countryCode: "AE", region: "Middle East", lat: 24.45, lng: 54.38 },
  },
  {
    keywords: ["iran", "tehran", "iranian"],
    match: { countryName: "Iran", countryCode: "IR", region: "Middle East", lat: 35.69, lng: 51.39 },
  },
  {
    keywords: ["turkey", "turkiye", "ankara", "istanbul", "turkish"],
    match: { countryName: "Turkey", countryCode: "TR", region: "Middle East", lat: 39.93, lng: 32.86 },
  },
  {
    keywords: ["syria", "damascus", "syrian"],
    match: { countryName: "Syria", countryCode: "SY", region: "Middle East", lat: 33.51, lng: 36.28 },
  },
  {
    keywords: ["lebanon", "beirut", "lebanese"],
    match: { countryName: "Lebanon", countryCode: "LB", region: "Middle East", lat: 33.89, lng: 35.5 },
  },
  {
    keywords: ["qatar", "doha"],
    match: { countryName: "Qatar", countryCode: "QA", region: "Middle East", lat: 25.29, lng: 51.53 },
  },
  {
    keywords: ["china", "beijing", "shanghai", "chinese", "hong kong"],
    match: { countryName: "China", countryCode: "CN", region: "Asia-Pacific", lat: 39.9, lng: 116.41 },
  },
  {
    keywords: ["taiwan", "taipei", "tsmc"],
    match: { countryName: "Taiwan", countryCode: "TW", region: "Asia-Pacific", lat: 25.03, lng: 121.57 },
  },
  {
    keywords: ["japan", "tokyo", "osaka", "japanese", "yen"],
    match: { countryName: "Japan", countryCode: "JP", region: "Asia-Pacific", lat: 35.68, lng: 139.69 },
  },
  {
    keywords: ["south korea", "seoul", "korean", "samsung"],
    match: { countryName: "South Korea", countryCode: "KR", region: "Asia-Pacific", lat: 37.57, lng: 126.98 },
  },
  {
    keywords: ["india", "new delhi", "mumbai", "bengaluru", "indian"],
    match: { countryName: "India", countryCode: "IN", region: "Asia-Pacific", lat: 28.61, lng: 77.21 },
  },
  {
    keywords: ["pakistan", "islamabad", "karachi"],
    match: { countryName: "Pakistan", countryCode: "PK", region: "Asia-Pacific", lat: 33.68, lng: 73.05 },
  },
  {
    keywords: ["indonesia", "jakarta", "indonesian"],
    match: { countryName: "Indonesia", countryCode: "ID", region: "Asia-Pacific", lat: -6.21, lng: 106.85 },
  },
  {
    keywords: ["singapore"],
    match: { countryName: "Singapore", countryCode: "SG", region: "Asia-Pacific", lat: 1.35, lng: 103.82 },
  },
  {
    keywords: ["vietnam", "hanoi", "ho chi minh"],
    match: { countryName: "Vietnam", countryCode: "VN", region: "Asia-Pacific", lat: 21.03, lng: 105.85 },
  },
  {
    keywords: ["australia", "sydney", "melbourne", "canberra", "australian"],
    match: { countryName: "Australia", countryCode: "AU", region: "Asia-Pacific", lat: -33.87, lng: 151.21 },
  },
  {
    keywords: ["new zealand", "wellington", "auckland"],
    match: { countryName: "New Zealand", countryCode: "NZ", region: "Asia-Pacific", lat: -41.29, lng: 174.78 },
  },
  {
    keywords: ["philippines", "manila"],
    match: { countryName: "Philippines", countryCode: "PH", region: "Asia-Pacific", lat: 14.6, lng: 120.98 },
  },
  {
    keywords: ["thailand", "bangkok"],
    match: { countryName: "Thailand", countryCode: "TH", region: "Asia-Pacific", lat: 13.76, lng: 100.5 },
  },
];

export function inferLocationFromText(
  text: string,
  fallback: LocationMatch
): LocationMatch {
  const normalized = ` ${text.toLowerCase()} `;
  for (const rule of GEO_KEYWORD_RULES) {
    for (const kw of rule.keywords) {
      if (normalized.includes(kw)) {
        return rule.match;
      }
    }
  }

  // Fallback: scan all country names from world-atlas
  const allCountries = getCountryFeatures();
  for (const c of allCountries) {
    if (c.name.length >= 5 && normalized.includes(` ${c.name.toLowerCase()} `)) {
      return {
        countryName: c.name,
        countryCode: c.iso2,
        region: c.region,
        lat: c.centroid.lat,
        lng: c.centroid.lng,
      };
    }
  }

  return fallback;
}
