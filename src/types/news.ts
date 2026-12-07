export type NewsCategory =
  | "geopolitics"
  | "economy"
  | "tech"
  | "climate"
  | "society";

export type WorldRegion =
  | "Global"
  | "Africa"
  | "Americas"
  | "Asia-Pacific"
  | "Europe"
  | "Middle East";

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  publishedAt: string;
  category: NewsCategory;
  countryName: string;
  countryCode: string;
  region: Exclude<WorldRegion, "Global">;
  lat: number;
  lng: number;
  imageUrl?: string;
  isBreaking?: boolean;
}

export interface CountryGeometry {
  type: string;
  coordinates: unknown[];
}

export interface CountryFeature {
  type: "Feature";
  id: string;
  iso2: string;
  iso3: string;
  name: string;
  region: Exclude<WorldRegion, "Global">;
  centroid: GeoPoint;
  properties: {
    name: string;
  };
  geometry: CountryGeometry;
}

export interface NewsArc {
  id: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  color: [string, string];
  label: string;
  sourceCountry: string;
  targetCountry: string;
}

export interface NewsApiResponse {
  articles: NewsArticle[];
  mode: "live" | "hybrid" | "fallback";
  fetchedAt: string;
  sourcesUsed: string[];
  totalCount: number;
  country?: string | null;
  query?: string | null;
}
