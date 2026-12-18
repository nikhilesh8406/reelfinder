import { movies as sampleMovies } from "./data/movies.js";

const cacheDurationMs = 30 * 60 * 1000;
const maxCandidates = 20;
const maxResults = 12;

const languageNames = {
  ar: "Arabic",
  bn: "Bengali",
  de: "German",
  en: "English",
  es: "Spanish",
  fr: "French",
  hi: "Hindi",
  id: "Indonesian",
  it: "Italian",
  ja: "Japanese",
  kn: "Kannada",
  ko: "Korean",
  ml: "Malayalam",
  mr: "Marathi",
  pt: "Portuguese",
  ru: "Russian",
  ta: "Tamil",
  te: "Telugu",
  th: "Thai",
  tr: "Turkish",
  zh: "Chinese",
};

const genreNames = {
  12: "Adventure",
  14: "Fantasy",
  16: "Animation",
  18: "Drama",
  27: "Horror",
  28: "Action",
  35: "Comedy",
  36: "History",
  37: "Western",
  53: "Thriller",
  80: "Crime",
  99: "Documentary",
  878: "Sci-Fi",
  9648: "Mystery",
  10402: "Music",
  10749: "Romance",
  10751: "Family",
  10752: "War",
};

function providerLabel(providerName) {
  const name = providerName.toLowerCase();
  if (name.includes("netflix")) return "Netflix";
  if (name.includes("prime video")) return "Prime Video";
  if (name.includes("hotstar")) return "JioHotstar";
  if (name === "zee5") return "ZEE5";
  if (name.includes("sony liv")) return "SonyLIV";
  if (name.includes("sun nxt")) return "Sun NXT";
  if (name === "aha") return "aha";
  if (name === "hoichoi") return "hoichoi";
  return null;
}

function buildError(message, statusCode = 502) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function tmdbRequest(path, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  url.search = new URLSearchParams({
    api_key: process.env.TMDB_API_KEY,
    ...params,
  }).toString();

  let response;
  try {
    response = await fetch(url);
  } catch {
    throw buildError("Could not reach TMDb. Try again shortly.");
  }
  if (!response.ok) throw buildError(`TMDb returned HTTP ${response.status}.`);
  return response.json();
}

async function omdbRequest(title, year) {
  const url = new URL("https://www.omdbapi.com/");
  url.search = new URLSearchParams({
    apikey: process.env.OMDB_API_KEY,
    t: title,
    y: String(year),
    type: "movie",
  }).toString();

  let response;
  try {
    response = await fetch(url);
  } catch {
    throw buildError("Could not reach OMDb. Try again shortly.");
  }
  if (!response.ok) throw buildError(`OMDb returned HTTP ${response.status}.`);

  const data = await response.json();
  if (data.Response === "False" && /invalid api key|request limit/i.test(data.Error || "")) {
    throw buildError("OMDb rejected its API key or the request limit was reached.");
  }
  return data.Response === "True" ? data : null;
}

function getRecentStartDate() {
  const start = new Date();
  start.setMonth(start.getMonth() - 18);
  return start.toISOString().slice(0, 10);
}

export function sortMovies(movies, sort = "releaseDate") {
  return [...movies].sort((a, b) => {
    if (sort === "rating") return b.imdbRating - a.imdbRating;
    if (sort === "year") return b.year - a.year || b.imdbRating - a.imdbRating;

    const aReleaseDate = a.releaseDate || `${a.year}-01-01`;
    const bReleaseDate = b.releaseDate || `${b.year}-01-01`;
    return bReleaseDate.localeCompare(aReleaseDate) || b.imdbRating - a.imdbRating;
  });
}

async function mapCandidate(movie, region) {
  const year = Number(movie.release_date?.slice(0, 4));
  if (!year || !movie.title) return null;

  const [watchData, imdbData] = await Promise.all([
    tmdbRequest(`/movie/${movie.id}/watch/providers`),
    omdbRequest(movie.title, year),
  ]);
  if (!imdbData || !imdbData.imdbID) return null;

  const imdbRating = Number(imdbData.imdbRating);
  if (!Number.isFinite(imdbRating) || imdbRating < 7.5) return null;

  const regionData = watchData.results?.[region];
  const provider = (regionData?.flatrate || [])
    .map((item) => providerLabel(item.provider_name))
    .find(Boolean);
  if (!provider) return null;

  return {
    title: movie.title,
    year,
    releaseDate: movie.release_date,
    imdbRating,
    language: languageNames[movie.original_language] || movie.original_language.toUpperCase(),
    genres: (movie.genre_ids || []).map((id) => genreNames[id]).filter(Boolean),
    platform: provider,
    imdbId: imdbData.imdbID,
    poster: movie.poster_path || "",
    description: movie.overview || "",
    featured: false,
  };
}

let cachedCatalog;

export function getCatalogConfiguration() {
  const hasTmdbKey = Boolean(process.env.TMDB_API_KEY?.trim());
  const hasOmdbKey = Boolean(process.env.OMDB_API_KEY?.trim());
  return {
    liveEnabled: hasTmdbKey && hasOmdbKey,
    region: (process.env.TMDB_REGION || "IN").trim().toUpperCase(),
    missingKeys: [
      ...(hasTmdbKey ? [] : ["TMDB_API_KEY"]),
      ...(hasOmdbKey ? [] : ["OMDB_API_KEY"]),
    ],
  };
}

export function getSampleMovies() {
  return sampleMovies;
}

export async function getLiveMovies() {
  const configuration = getCatalogConfiguration();
  if (!configuration.liveEnabled) {
    throw new Error("Live movie data requires both TMDB_API_KEY and OMDB_API_KEY.");
  }
  if (cachedCatalog && cachedCatalog.expiresAt > Date.now()) return cachedCatalog.value;

  const now = new Date();
  const region = configuration.region;
  const discovery = await tmdbRequest("/discover/movie", {
    include_adult: "false",
    language: "en-US",
    region,
    watch_region: region,
    with_watch_monetization_types: "flatrate",
    sort_by: "primary_release_date.desc",
    "primary_release_date.gte": getRecentStartDate(),
    "primary_release_date.lte": now.toISOString().slice(0, 10),
    "vote_average.gte": "6.5",
    "vote_count.gte": "50",
    page: "1",
  });

  const movies = (await Promise.all(
    (discovery.results || []).slice(0, maxCandidates).map((movie) => mapCandidate(movie, region)),
  ))
    .filter(Boolean)
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate) || b.imdbRating - a.imdbRating)
    .slice(0, maxResults)
    .map((movie, index) => ({ ...movie, featured: index === 0 }));

  const value = { movies, updatedAt: new Date().toISOString(), region };
  cachedCatalog = { value, expiresAt: Date.now() + cacheDurationMs };
  return value;
}
