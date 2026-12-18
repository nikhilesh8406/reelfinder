import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownWideNarrow,
  ArrowRight,
  Check,
  ChevronDown,
  Clapperboard,
  ExternalLink,
  Film,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from "lucide-react";

const commonLanguages = ["English", "Hindi", "Kannada", "Malayalam", "Tamil", "Telugu"];
const genres = ["All genres", "Action", "Adventure", "Animation", "Comedy", "Crime", "Documentary", "Drama", "Family", "Fantasy", "History", "Horror", "Mystery", "Romance", "Sci-Fi", "Thriller", "War", "Western"];
const platforms = ["All platforms", "JioHotstar", "Netflix", "Prime Video", "SonyLIV", "Sun NXT", "ZEE5", "aha", "hoichoi"];

function platformSearch(platform, title) {
  const query = encodeURIComponent(title);
  if (platform === "Netflix") return `https://www.netflix.com/search?q=${query}`;
  if (platform === "Prime Video") return `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${query}`;
  if (platform === "ZEE5") return `https://www.zee5.com/search?q=${query}`;
  if (platform === "SonyLIV") return `https://www.sonyliv.com/search?q=${query}`;
  if (platform === "Sun NXT") return `https://www.sunnxt.com/search?searchText=${query}`;
  if (platform === "aha") return `https://www.aha.video/search?query=${query}`;
  if (platform === "hoichoi") return `https://www.hoichoi.tv/search?q=${query}`;
  return `https://www.hotstar.com/in/search?q=${query}`;
}

function getPosterUrl(poster) {
  if (!poster) return "";
  return poster.startsWith("http") ? poster : `https://image.tmdb.org/t/p/w500${poster}`;
}

function formatReleaseDate(releaseDate) {
  if (!releaseDate) return "";
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${releaseDate}T00:00:00Z`));
}

function MovieCard({ movie }) {
  const [imageFailed, setImageFailed] = useState(false);
  const posterUrl = getPosterUrl(movie.poster);

  return (
    <article className="movie-card">
      <a className="poster-wrap" href={`https://www.imdb.com/title/${movie.imdbId}/`} target="_blank" rel="noreferrer" aria-label={`View ${movie.title} on IMDb`}>
        {!imageFailed && movie.poster && (
          <img className="poster" src={posterUrl} alt={`${movie.title} poster`} loading="lazy" onError={() => setImageFailed(true)} />
        )}
        {(imageFailed || !movie.poster) && <div className="poster-fallback"><Film size={34} /><span>{movie.title}</span></div>}
        <div className="poster-shade" />
        <span className="featured-pill"><Sparkles size={12} /> Streaming now</span>
        <span className="imdb-badge"><span className="imdb-label">IMDb</span><Star size={13} fill="currentColor" /> {movie.imdbRating.toFixed(1)}</span>
        <span className="poster-open"><ExternalLink size={16} /></span>
      </a>
      <div className="movie-info">
        <div className="movie-heading">
          <h3>{movie.title}</h3>
          <span className="movie-year">{movie.year}</span>
        </div>
        <p className="movie-description">{movie.description}</p>
        <div className="movie-tags">
          <span>{movie.language}</span>
          {movie.genres.slice(0, 2).map((genre) => <span key={genre}>{genre}</span>)}
          {movie.releaseDate && <span>Released {formatReleaseDate(movie.releaseDate)}</span>}
        </div>
        <div className="movie-footer">
          <a className="review-link" href={`https://www.imdb.com/title/${movie.imdbId}/reviews/`} target="_blank" rel="noreferrer">Read IMDb reviews <ExternalLink size={12} /></a>
          <a className="watch-link" href={platformSearch(movie.platform, movie.title)} target="_blank" rel="noreferrer">
            {movie.platform} <ExternalLink size={13} />
          </a>
        </div>
      </div>
    </article>
  );
}

function App() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [catalogInfo, setCatalogInfo] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("All languages");
  const [genre, setGenre] = useState("All genres");
  const [platform, setPlatform] = useState("All platforms");
  const [sort, setSort] = useState("releaseDate");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("All OTT");
  const languages = useMemo(() => [
    "All languages",
    ...new Set([...commonLanguages, ...movies.map((movie) => movie.language)]),
  ], [movies]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ sort });
    if (search.trim()) params.set("search", search.trim());
    if (language !== "All languages") params.set("language", language);
    if (genre !== "All genres") params.set("genre", genre);
    if (platform !== "All platforms") params.set("platform", platform);

    setLoading(true);
    fetch(`/api/movies?${params}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to load movies right now.");
        return data;
      })
      .then((data) => {
        setMovies(data.movies);
        setCatalogInfo(data);
        setError("");
      })
      .catch((fetchError) => {
        if (fetchError.name !== "AbortError") setError(fetchError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [search, language, genre, platform, sort, refreshTick]);

  useEffect(() => {
    const intervalId = window.setInterval(() => setRefreshTick((tick) => tick + 1), 30 * 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  const featuredMovie = useMemo(() => movies.find((movie) => movie.featured) || movies[0], [movies]);
  const alternateMovie = movies.find((movie) => movie.imdbId !== featuredMovie?.imdbId) || featuredMovie;
  const visibleMovies = activeTab === "Top IMDb"
    ? movies.filter((movie) => movie.imdbRating >= 8)
    : movies;
  const hasFilters = search || language !== "All languages" || genre !== "All genres" || platform !== "All platforms";

  function resetFilters() {
    setSearch("");
    setLanguage("All languages");
    setGenre("All genres");
    setPlatform("All platforms");
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#" aria-label="ReelFinder home">
          <span className="brand-mark"><Clapperboard size={19} strokeWidth={2.2} /></span>
          <span>reel<span className="brand-accent">finder</span></span>
        </a>
        <nav className="top-nav" aria-label="Main navigation">
          <a className="nav-active" href="#discover">Discover</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <a className="top-cta" href="#discover">Find a movie <ArrowRight size={15} /></a>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> YOUR NEXT GREAT WATCH STARTS HERE</div>
          <h1>Less scrolling.<br />More <span>movie magic.</span></h1>
          <p>Great movies, worth your time. Find the ones people love, in any language, and stream them where you already watch.</p>
          <a href="#discover" className="hero-button">Explore movies <ArrowRight size={16} /></a>
          <div className="hero-proof">
            <div className="avatar-stack" aria-hidden="true"><span>J</span><span>M</span><span>A</span><span>R</span></div>
            <p><strong>Good stories, backed by ratings.</strong><br /><span>IMDb scores and reviews at a glance.</span></p>
          </div>
        </div>
        <div className="hero-art" aria-label={featuredMovie ? `Featured movie: ${featuredMovie.title}` : "Movie collage"}>
          <div className="hero-glow" />
          <div className="hero-poster hero-poster-back">
            {alternateMovie?.poster && <img src={getPosterUrl(alternateMovie.poster)} alt="" />}
          </div>
          <div className="hero-poster hero-poster-front">
            {featuredMovie?.poster && <img src={getPosterUrl(featuredMovie.poster)} alt="" />}
          </div>
          <div className="rating-float"><span className="float-star"><Star size={15} fill="currentColor" /></span><span><strong>{featuredMovie?.imdbRating.toFixed(1) || "8.0"}</strong><small>IMDb rating</small></span></div>
          <div className="hero-note"><span className="note-icon"><Sparkles size={14} /></span><span><strong>Fresh releases</strong><small>{featuredMovie?.title || "New movies to discover"}</small></span></div>
          <span className="art-spark art-spark-one">✳</span>
          <span className="art-spark art-spark-two">✦</span>
        </div>
        <div className="hero-bottom">
          <span><span className="status-dot" /> HANDPICKED FOR MOVIE LOVERS</span>
          <span>01 — 04 <span className="hero-bottom-line" /></span>
        </div>
      </section>

      <section className="discovery" id="discover">
        <div className="section-heading">
          <div>
            <span className="section-kicker">RECENT FILM RELEASES · STREAMING NOW</span>
            <h2>New movies. <span>Streaming now.</span></h2>
            <p>Find recent releases currently streaming, then narrow by language, genre, service, or IMDb rating.</p>
          </div>
          <div className="platform-legend"><span>STREAMING ON</span><i className="netflix-mark">N</i><i className="prime-mark">prime</i><i className="hotstar-mark">hotstar</i></div>
        </div>

        <div className="discovery-toolbar">
          <div className="tabs" role="tablist" aria-label="Movie collection">
            {["All OTT", "Top IMDb"].map((tab) => (
              <button className={`tab ${activeTab === tab ? "tab-active" : ""}`} key={tab} onClick={() => setActiveTab(tab)} role="tab" aria-selected={activeTab === tab}>{tab}</button>
            ))}
          </div>
          <div className="toolbar-actions">
            <label className="search-field">
              <Search size={16} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a movie..." aria-label="Search movies" />
              {search && <button className="clear-search" onClick={() => setSearch("")} aria-label="Clear search"><X size={14} /></button>}
            </label>
            <button className={`filter-toggle ${filtersOpen ? "filter-toggle-active" : ""}`} onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen}>
              <SlidersHorizontal size={15} /> Filters <ChevronDown size={14} />
            </button>
            <label className="sort-select"><ArrowDownWideNarrow size={15} /><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort movies"><option value="releaseDate">Newest release</option><option value="rating">IMDb rating</option></select></label>
          </div>
        </div>

        {filtersOpen && (
          <div className="filter-panel">
            <label>Language<select value={language} onChange={(event) => setLanguage(event.target.value)}>{languages.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Genre<select value={genre} onChange={(event) => setGenre(event.target.value)}>{genres.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Streaming on<select value={platform} onChange={(event) => setPlatform(event.target.value)}>{platforms.map((item) => <option key={item}>{item}</option>)}</select></label>
            {hasFilters && <button className="reset-filters" onClick={resetFilters}><X size={13} /> Clear all</button>}
          </div>
        )}

        <div className="results-meta">
          <span>{loading ? "Finding your next watch..." : <><strong>{visibleMovies.length}</strong> movies worth your time</>}</span>
          <span className="results-note"><Check size={13} /> Rated by real moviegoers</span>
        </div>
        {catalogInfo && (
          <div className={`catalog-status ${catalogInfo.source === "live" ? "catalog-status-live" : ""}`}>
            {catalogInfo.source === "live"
              ? `Live OTT picks for ${catalogInfo.region} · refreshed every ${catalogInfo.refreshMinutes} minutes · last updated ${new Date(catalogInfo.updatedAt).toLocaleTimeString()}`
              : catalogInfo.source === "mongodb"
                ? `Showing saved MongoDB movies. Add ${catalogInfo.missingKeys.join(" and ")} to .env to enable automatic OTT updates.`
                : `Sample list only. Add ${catalogInfo.missingKeys.join(" and ")} to .env to enable live movie and OTT updates.`}
          </div>
        )}

        {error ? (
          <div className="empty-state"><Film size={30} /><h3>Couldn’t load movies</h3><p>{error} Check that the API server is running.</p></div>
        ) : loading ? (
          <div className="loading-grid">{[1, 2, 3, 4].map((item) => <div className="skeleton-card" key={item}><div /><span /><span /></div>)}</div>
        ) : visibleMovies.length ? (
          <div className="movie-grid">{visibleMovies.map((movie) => <MovieCard movie={movie} key={movie.imdbId} />)}</div>
        ) : (
          <div className="empty-state"><Film size={30} /><h3>No movies found</h3><p>Try a different search or loosen your filters.</p><button onClick={resetFilters}>Clear filters <ArrowRight size={14} /></button></div>
        )}
        <p className="availability-note">Streaming availability and IMDb ratings can change. Release dates are for the films themselves; the data source does not provide the exact date each title was added to an OTT service.</p>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-title"><span className="section-kicker">A BETTER WAY TO PICK</span><h2>Three steps to <span>movie night.</span></h2></div>
        <div className="steps">
          <div className="step"><span className="step-number">01</span><Search size={19} /><h3>Find your vibe</h3><p>Search a title or filter by language, genre, and streaming service.</p></div>
          <div className="step"><span className="step-number">02</span><Star size={19} /><h3>Check the reviews</h3><p>Compare IMDb ratings and read moviegoer reviews before choosing.</p></div>
          <div className="step"><span className="step-number">03</span><ExternalLink size={19} /><h3>Find where to watch</h3><p>Open the streaming service search to check current availability.</p></div>
        </div>
      </section>

      <footer className="footer">
        <a className="brand" href="#" aria-label="ReelFinder home"><span className="brand-mark"><Clapperboard size={17} /></span><span>reel<span className="brand-accent">finder</span></span></a>
        <span>Made for people who love a good story. <span className="footer-heart">♥</span></span>
        <div className="footer-credits">
          <a className="tmdb-credit" href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">
            <img src="https://www.themoviedb.org/assets/v4/logos/v2/blue_long_2-9665a76b1ae401a510ec1e0ca40ddcb3b0cfe45f1d51b77a308fea0845885648.svg" alt="The Movie Database" />
          </a>
          <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
          <span>Streaming availability data provided by <a href="https://www.justwatch.com/" target="_blank" rel="noreferrer">JustWatch</a> via TMDB. IMDb ratings via OMDb.</span>
        </div>
        <span className="footer-disclaimer">Streaming links open platform search; availability and ratings may change.</span>
      </footer>
    </main>
  );
}

export default App;
