export interface SummaryKPIs {
  total_titles: number;
  total_movies: number;
  total_tv_shows: number;
  movies_percentage: number;
  tv_shows_percentage: number;
  total_countries: number;
  total_directors: number;
  total_genres: number;
  total_ratings: number;
  min_release_year: number;
  max_release_year: number;
  latest_addition: string;
}

export interface DurationBin {
  bin_range: string;
  min_val: number;
  max_val: number;
  count: number;
}

export interface MovieStats {
  total_movies: number;
  avg_duration_minutes: number;
  median_duration_minutes: number;
  min_duration_minutes: number;
  max_duration_minutes: number;
  duration_distribution: DurationBin[];
  top_genres: { genre: string; count: number }[];
  top_directors: { director: string; count: number }[];
  rating_breakdown: { rating: string; count: number }[];
}

export interface TVShowStats {
  total_tv_shows: number;
  season_distribution: { seasons: string; count: number }[];
  top_genres: { genre: string; count: number }[];
  top_countries: { country: string; count: number }[];
  rating_breakdown: { rating: string; count: number }[];
}

export interface CountryStat {
  country: string;
  total_shows: number;
  movies_count: number;
  tv_shows_count: number;
  percentage_of_total: number;
}

export interface GenreStat {
  genre: string;
  total_count: number;
  movies_count: number;
  tv_shows_count: number;
}

export interface RatingStat {
  rating: string;
  count: number;
  percentage: number;
  target_audience: string;
}

export interface TrendItem {
  year: number;
  total_shows: number;
  movies: number;
  tv_shows: number;
}

export interface TitleRecord {
  show_id: string;
  platform?: string;
  type: string;
  title: string;
  director: string;
  cast: string;
  country: string;
  date_added: string;
  release_year: number;
  rating: string;
  duration: string;
  listed_in: string;
  description: string;
}

export interface AvailableFilters {
  platforms?: string[];
  types?: string[];
  years?: number[];
  countries?: string[];
  genres?: string[];
  ratings?: string[];
  durations?: string[];
}

export interface SearchResponse {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  items: TitleRecord[];
  available_filters: AvailableFilters;
}

export interface SearchQuery {
  query?: string;
  platform?: string;
  type?: string;
  country?: string;
  genre?: string;
  rating?: string;
  release_year?: number;
  releaseYearMin?: number;
  releaseYearMax?: number;
  duration?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface IngestResponse {
  status: string;
  message: string;
  total_rows?: number;
  records_ingested: number;
  records_imported?: number;
  duplicate_records_skipped?: number;
  invalid_records_skipped?: number;
  final_total_records?: number;
  total_records: number;
  matched_headers: string[];
  sample_titles: string[];
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

// Fallback data cached from actual dataset execution
const FALLBACK_SUMMARY: SummaryKPIs = {
  total_titles: 11107,
  total_movies: 7730,
  total_tv_shows: 3377,
  movies_percentage: 69.6,
  tv_shows_percentage: 30.4,
  total_countries: 122,
  total_directors: 5008,
  total_genres: 50,
  total_ratings: 21,
  min_release_year: 1925,
  max_release_year: 2026,
  latest_addition: "Monsoon Festival AMA-0661"
};

const FALLBACK_COUNTRIES: CountryStat[] = [
  { country: "United States", total_shows: 3689, movies_count: 2751, tv_shows_count: 938, percentage_of_total: 46.25 },
  { country: "India", total_shows: 1046, movies_count: 962, tv_shows_count: 84, percentage_of_total: 13.11 },
  { country: "United Kingdom", total_shows: 804, movies_count: 532, tv_shows_count: 272, percentage_of_total: 10.08 },
  { country: "Canada", total_shows: 445, movies_count: 319, tv_shows_count: 126, percentage_of_total: 5.58 },
  { country: "France", total_shows: 393, movies_count: 303, tv_shows_count: 90, percentage_of_total: 4.93 },
  { country: "Japan", total_shows: 318, movies_count: 119, tv_shows_count: 199, percentage_of_total: 3.99 },
  { country: "Spain", total_shows: 232, movies_count: 171, tv_shows_count: 61, percentage_of_total: 2.91 },
  { country: "South Korea", total_shows: 231, movies_count: 61, tv_shows_count: 170, percentage_of_total: 2.90 },
  { country: "Germany", total_shows: 226, movies_count: 168, tv_shows_count: 58, percentage_of_total: 2.83 },
  { country: "Mexico", total_shows: 169, movies_count: 111, tv_shows_count: 58, percentage_of_total: 2.12 }
];

const FALLBACK_RATINGS: RatingStat[] = [
  { rating: "TV-MA", count: 3207, percentage: 36.41, target_audience: "Mature / Adults (18+)" },
  { rating: "TV-14", count: 2160, percentage: 24.53, target_audience: "Teens (13+ / 14+)" },
  { rating: "TV-PG", count: 863, percentage: 9.80, target_audience: "Kids & Family" },
  { rating: "R", count: 799, percentage: 9.07, target_audience: "Mature / Adults (18+)" },
  { rating: "PG-13", count: 490, percentage: 5.56, target_audience: "Teens (13+ / 14+)" },
  { rating: "TV-Y7", count: 334, percentage: 3.79, target_audience: "Kids & Family" },
  { rating: "TV-Y", count: 307, percentage: 3.49, target_audience: "Kids & Family" },
  { rating: "PG", count: 287, percentage: 3.26, target_audience: "Kids & Family" },
  { rating: "TV-G", count: 220, percentage: 2.50, target_audience: "Kids & Family" },
  { rating: "NR", count: 80, percentage: 0.91, target_audience: "Mature / Adults (18+)" },
  { rating: "G", count: 41, percentage: 0.47, target_audience: "Kids & Family" }
];

const FALLBACK_GENRES: GenreStat[] = [
  { genre: "International Movies", total_count: 2752, movies_count: 2752, tv_shows_count: 0 },
  { genre: "Dramas", total_count: 2427, movies_count: 2427, tv_shows_count: 0 },
  { genre: "Comedies", total_count: 1674, movies_count: 1674, tv_shows_count: 0 },
  { genre: "International TV Shows", total_count: 1351, movies_count: 0, tv_shows_count: 1351 },
  { genre: "Documentaries", total_count: 869, movies_count: 869, tv_shows_count: 0 },
  { genre: "Action & Adventure", total_count: 859, movies_count: 859, tv_shows_count: 0 },
  { genre: "TV Dramas", total_count: 763, movies_count: 0, tv_shows_count: 763 },
  { genre: "Independent Movies", total_count: 756, movies_count: 756, tv_shows_count: 0 },
  { genre: "Children & Family Movies", total_count: 641, movies_count: 641, tv_shows_count: 0 },
  { genre: "Romantic Movies", total_count: 616, movies_count: 616, tv_shows_count: 0 },
  { genre: "TV Comedies", total_count: 581, movies_count: 0, tv_shows_count: 581 }
];

const FALLBACK_TRENDS: TrendItem[] = [
  { year: 2010, total_shows: 194, movies: 154, tv_shows: 40 },
  { year: 2011, total_shows: 185, movies: 145, tv_shows: 40 },
  { year: 2012, total_shows: 237, movies: 173, tv_shows: 64 },
  { year: 2013, total_shows: 288, movies: 225, tv_shows: 63 },
  { year: 2014, total_shows: 352, movies: 264, tv_shows: 88 },
  { year: 2015, total_shows: 560, movies: 398, tv_shows: 162 },
  { year: 2016, total_shows: 902, movies: 658, tv_shows: 244 },
  { year: 2017, total_shows: 1032, movies: 767, tv_shows: 265 },
  { year: 2018, total_shows: 1147, movies: 767, tv_shows: 380 },
  { year: 2019, total_shows: 1113, movies: 687, tv_shows: 426 },
  { year: 2020, total_shows: 1037, movies: 575, tv_shows: 462 },
  { year: 2021, total_shows: 667, movies: 322, tv_shows: 345 },
  { year: 2022, total_shows: 75, movies: 46, tv_shows: 29 },
  { year: 2023, total_shows: 65, movies: 43, tv_shows: 22 },
  { year: 2024, total_shows: 85, movies: 68, tv_shows: 17 },
  { year: 2025, total_shows: 83, movies: 63, tv_shows: 20 },
  { year: 2026, total_shows: 69, movies: 43, tv_shows: 26 }
];

const FALLBACK_MOVIES: MovieStats = {
  total_movies: 6131,
  avg_duration_minutes: 99.6,
  median_duration_minutes: 98.0,
  min_duration_minutes: 3,
  max_duration_minutes: 312,
  duration_distribution: [
    { bin_range: "3-23m", min_val: 3, max_val: 23, count: 22 },
    { bin_range: "23-44m", min_val: 23, max_val: 44, count: 68 },
    { bin_range: "44-64m", min_val: 44, max_val: 64, count: 180 },
    { bin_range: "64-85m", min_val: 64, max_val: 85, count: 680 },
    { bin_range: "85-106m", min_val: 85, max_val: 106, count: 2450 },
    { bin_range: "106-126m", min_val: 106, max_val: 126, count: 1530 },
    { bin_range: "126-147m", min_val: 126, max_val: 147, count: 720 },
    { bin_range: "147-167m", min_val: 147, max_val: 167, count: 310 },
    { bin_range: "167-188m", min_val: 167, max_val: 188, count: 120 },
    { bin_range: "188-209m", min_val: 188, max_val: 209, count: 35 },
    { bin_range: "209-229m", min_val: 209, max_val: 229, count: 10 },
    { bin_range: "229-250m", min_val: 229, max_val: 250, count: 4 },
    { bin_range: "250-270m", min_val: 250, max_val: 270, count: 1 },
    { bin_range: "270-291m", min_val: 270, max_val: 291, count: 0 },
    { bin_range: "291-312m", min_val: 291, max_val: 312, count: 1 }
  ],
  top_genres: [
    { genre: "International Movies", count: 2752 },
    { genre: "Dramas", count: 2427 },
    { genre: "Comedies", count: 1674 },
    { genre: "Documentaries", count: 869 },
    { genre: "Action & Adventure", count: 859 }
  ],
  top_directors: [
    { director: "Rajiv Chilaka", count: 19 },
    { director: "Raúl Campos, Jan Suter", count: 18 },
    { director: "Suhas Kadav", count: 16 },
    { director: "Marcus Raboy", count: 15 },
    { director: "Jay Karas", count: 14 }
  ],
  rating_breakdown: [
    { rating: "TV-MA", count: 2062 },
    { rating: "TV-14", count: 1427 },
    { rating: "R", count: 797 },
    { rating: "TV-PG", count: 540 },
    { rating: "PG-13", count: 482 }
  ]
};

const FALLBACK_TV: TVShowStats = {
  total_tv_shows: 2676,
  season_distribution: [
    { seasons: "1 Season", count: 1793 },
    { seasons: "2 Seasons", count: 425 },
    { seasons: "3 Seasons", count: 199 },
    { seasons: "4 Seasons", count: 95 },
    { seasons: "5 Seasons", count: 65 },
    { seasons: "6 Seasons", count: 33 },
    { seasons: "7 Seasons", count: 23 },
    { seasons: "8 Seasons", count: 17 },
    { seasons: "9 Seasons", count: 9 },
    { seasons: "10 Seasons", count: 7 }
  ],
  top_genres: [
    { genre: "International TV Shows", count: 1351 },
    { genre: "TV Dramas", count: 763 },
    { genre: "TV Comedies", count: 581 },
    { genre: "Crime TV Shows", count: 470 },
    { genre: "Kids' TV", count: 451 }
  ],
  top_countries: [
    { country: "United States", count: 760 },
    { country: "United Kingdom", count: 213 },
    { country: "Japan", count: 169 },
    { country: "South Korea", count: 158 },
    { country: "India", count: 79 }
  ],
  rating_breakdown: [
    { rating: "TV-MA", count: 1145 },
    { rating: "TV-14", count: 733 },
    { rating: "TV-PG", count: 323 },
    { rating: "TV-Y7", count: 195 },
    { rating: "TV-Y", count: 176 }
  ]
};

export async function fetchSummary(): Promise<SummaryKPIs> {
  try {
    const res = await fetch(`${API_BASE}/summary`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn("Using fallback summary data:", e);
    return FALLBACK_SUMMARY;
  }
}

export async function fetchMoviesStats(): Promise<MovieStats> {
  try {
    const res = await fetch(`${API_BASE}/movies`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn("Using fallback movies data:", e);
    return FALLBACK_MOVIES;
  }
}

export async function fetchTVShowsStats(): Promise<TVShowStats> {
  try {
    const res = await fetch(`${API_BASE}/tvshows`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn("Using fallback tv shows data:", e);
    return FALLBACK_TV;
  }
}

export async function fetchCountries(limit: number = 10): Promise<CountryStat[]> {
  try {
    const res = await fetch(`${API_BASE}/countries?limit=${limit}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn("Using fallback countries:", e);
    return FALLBACK_COUNTRIES.slice(0, limit);
  }
}

export async function fetchGenres(limit: number = 15): Promise<GenreStat[]> {
  try {
    const res = await fetch(`${API_BASE}/genres?limit=${limit}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn("Using fallback genres:", e);
    return FALLBACK_GENRES.slice(0, limit);
  }
}

export async function fetchRatings(): Promise<RatingStat[]> {
  try {
    const res = await fetch(`${API_BASE}/ratings`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn("Using fallback ratings:", e);
    return FALLBACK_RATINGS;
  }
}

export async function fetchTrends(): Promise<TrendItem[]> {
  try {
    const res = await fetch(`${API_BASE}/trends`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn("Using fallback trends:", e);
    return FALLBACK_TRENDS;
  }
}

export async function searchTitles(params: SearchQuery): Promise<SearchResponse> {
  const queryParts: string[] = [];

  if (params.query) queryParts.push(`query=${encodeURIComponent(params.query)}`);
  if (params.platform && params.platform !== "all") queryParts.push(`platform=${encodeURIComponent(params.platform)}`);
  if (params.type && params.type !== "all") queryParts.push(`type=${encodeURIComponent(params.type)}`);
  if (params.country && params.country !== "all") queryParts.push(`country=${encodeURIComponent(params.country)}`);
  if (params.genre && params.genre !== "all") queryParts.push(`genre=${encodeURIComponent(params.genre)}`);
  if (params.rating && params.rating !== "all") queryParts.push(`rating=${encodeURIComponent(params.rating)}`);
  if (params.release_year !== undefined && !isNaN(params.release_year)) {
    queryParts.push(`release_year=${params.release_year}`);
  }
  if (params.releaseYearMin !== undefined) queryParts.push(`release_year_min=${params.releaseYearMin}`);
  if (params.releaseYearMax !== undefined) queryParts.push(`release_year_max=${params.releaseYearMax}`);
  if (params.duration && params.duration !== "all") queryParts.push(`duration=${encodeURIComponent(params.duration)}`);
  if (params.sortBy) queryParts.push(`sort_by=${encodeURIComponent(params.sortBy)}`);
  if (params.sortOrder) queryParts.push(`sort_order=${encodeURIComponent(params.sortOrder)}`);
  if (params.page) queryParts.push(`page=${params.page}`);
  if (params.pageSize) queryParts.push(`page_size=${params.pageSize}`);

  const queryString = queryParts.length ? `?${queryParts.join("&")}` : "";

  const res = await fetch(`${API_BASE}/search${queryString}`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to query catalog: HTTP ${res.status}`);
  }
  return await res.json();
}

export function getExportUrl(params: SearchQuery): string {
  const queryParts: string[] = [];

  if (params.query) queryParts.push(`query=${encodeURIComponent(params.query)}`);
  if (params.platform && params.platform !== "all") queryParts.push(`platform=${encodeURIComponent(params.platform)}`);
  if (params.type && params.type !== "all") queryParts.push(`type=${encodeURIComponent(params.type)}`);
  if (params.country && params.country !== "all") queryParts.push(`country=${encodeURIComponent(params.country)}`);
  if (params.genre && params.genre !== "all") queryParts.push(`genre=${encodeURIComponent(params.genre)}`);
  if (params.rating && params.rating !== "all") queryParts.push(`rating=${encodeURIComponent(params.rating)}`);
  if (params.release_year !== undefined) queryParts.push(`release_year=${params.release_year}`);
  if (params.duration && params.duration !== "all") queryParts.push(`duration=${encodeURIComponent(params.duration)}`);

  const queryString = queryParts.length ? `?${queryParts.join("&")}` : "";
  return `${API_BASE}/export/csv${queryString}`;
}

export async function createTitle(data: Partial<TitleRecord>): Promise<TitleRecord> {
  const res = await fetch(`${API_BASE}/titles`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `HTTP ${res.status}: Failed to create title`);
  }
  return await res.json();
}

export async function deleteTitle(showId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/titles/${encodeURIComponent(showId)}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `HTTP ${res.status}: Failed to delete title`);
  }
  return await res.json();
}

export interface SchemaInfo {
  columns: { key: string; label: string; required: boolean; description: string }[];
  column_keys: string[];
  required_keys: string[];
  sample_rows: any[];
}

export async function fetchSchema(): Promise<SchemaInfo> {
  try {
    const res = await fetch(`${API_BASE}/ingestion/schema`, { cache: "no-store" });
    if (res.ok) return await res.json();
  } catch (e) {
    // fallback
  }
  return {
    columns: [
      { key: "type", label: "Type", required: true, description: "'Movie' or 'TV Show'" },
      { key: "title", label: "Title", required: true, description: "Title of the film or episodic show" },
      { key: "director", label: "Director", required: false, description: "Director name(s)" },
      { key: "cast", label: "Cast", required: false, description: "Key performers, comma-separated" },
      { key: "country", label: "Country", required: false, description: "Primary country of production" },
      { key: "date_added", label: "Date Added", required: false, description: "Ingestion date (e.g. September 25, 2021)" },
      { key: "release_year", label: "Release Year", required: true, description: "4-digit premiere year" },
      { key: "rating", label: "Rating", required: false, description: "Content classification (e.g. TV-MA, PG-13)" },
      { key: "duration", label: "Duration", required: false, description: "Runtime ('105 min', '2 Seasons')" },
      { key: "listed_in", label: "Genres", required: false, description: "Comma-separated genres" },
      { key: "description", label: "Synopsis", required: false, description: "Brief narrative overview or plot summary" },
      { key: "platform", label: "Platform", required: false, description: "Streaming platform (e.g. Netflix, Amazon Prime Video, JioHotstar)" }
    ],
    column_keys: [
      "type", "title", "director", "cast",
      "country", "date_added", "release_year", "rating",
      "duration", "listed_in", "description"
    ],
    required_keys: ["type", "title", "release_year"],
    sample_rows: []
  };
}

export function getTemplateDownloadUrl(format: "csv" | "excel" = "csv"): string {
  return `${API_BASE}/ingestion/template?format=${format}`;
}

export async function uploadDataset(file: File, platform?: string): Promise<IngestResponse> {
  const formData = new FormData();
  formData.append("file", file);
  if (platform && platform !== "auto") {
    formData.append("platform", platform);
  }

  const res = await fetch(`${API_BASE}/ingestion/upload`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Upload failed with HTTP ${res.status}`);
  }

  return await res.json();
}

export async function resetDataset(): Promise<any> {
  const res = await fetch(`${API_BASE}/ingestion/reset`, {
    method: "POST",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Failed to reset dataset: HTTP ${res.status}`);
  }
  return await res.json();
}
