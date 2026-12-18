# ReelFinder

A movie discovery site built with React, Vite, Express, and MongoDB. It features recent 2025–2026 films confirmed as currently available on OTT in India, IMDb ratings and review links, language and genre filters, and links to search each title on its streaming service.

## Run locally

1. Install dependencies with `npm install`.
2. Start the frontend and API together with `npm run dev`.
3. Open the Vite URL printed in the terminal (usually `http://localhost:5173`).

The API serves the included sample catalog until live API credentials are added. To enable automatic recent OTT recommendations:

1. Request a non-commercial [TMDB API key](https://www.themoviedb.org/settings/api).
2. Request an [OMDb API key](https://www.omdbapi.com/apikey.aspx) for IMDb ratings.
3. Add both values to the existing `.env` file as `TMDB_API_KEY` and `OMDB_API_KEY`. Keep these keys private and do not put them in frontend code.
4. Restart `npm run dev`.

The server checks recent movies available via subscription streaming in `TMDB_REGION` (default `IN`), keeps movies rated at least 7.5 on IMDb, and sorts by the film's full release date (newest first) or IMDb rating. An open page checks for updates every 30 minutes. Availability refreshes as TMDB/JustWatch data changes; it is not instantaneous. TMDB watch-provider results do not provide the exact date a title was added to an OTT service or a direct OTT deep link, so the platform buttons open that service's title search.

To use MongoDB instead of the sample catalog when live API keys are not set, add `MONGODB_URI` to `.env` and run `npm run seed`.

Useful scripts:

- `npm run build` — create the production frontend in `dist`.
- `npm start` — start the API server.
- `npm run seed` — replace the configured database's movie collection with the sample catalog.

IMDb ratings may change. Streaming availability varies by region; links open a title search on the listed service. TMDB and JustWatch attribution appears in the site footer.
