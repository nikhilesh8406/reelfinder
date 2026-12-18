import "dotenv/config";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import Movie from "./models/Movie.js";
import { getCatalogConfiguration, getLiveMovies, getSampleMovies, sortMovies } from "./movieCatalog.js";

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  const configuration = getCatalogConfiguration();
  res.json({
    status: "ok",
    source: configuration.liveEnabled ? "live" : mongoose.connection.readyState === 1 ? "mongodb" : "sample",
    region: configuration.region,
    missingKeys: configuration.missingKeys,
  });
});

app.get("/api/movies", async (req, res, next) => {
  try {
    const { search, language, genre, platform, sort = "releaseDate" } = req.query;
    const configuration = getCatalogConfiguration();
    let results;
    let source;
    let updatedAt = null;
    if (configuration.liveEnabled) {
      const liveCatalog = await getLiveMovies();
      results = liveCatalog.movies;
      updatedAt = liveCatalog.updatedAt;
      source = "live";
    } else if (mongoose.connection.readyState === 1) {
      results = await Movie.find().lean();
      source = "mongodb";
    } else {
      results = getSampleMovies();
      source = "sample";
    }

    const searchTerm = String(search || "").trim().toLowerCase();
    results = results.filter((movie) =>
      (!language || language === "All languages" || movie.language === language)
      && (!genre || genre === "All genres" || movie.genres.includes(genre))
      && (!platform || platform === "All platforms" || movie.platform === platform)
      && (!searchTerm || movie.title.toLowerCase().includes(searchTerm)),
    );
    results = sortMovies(results, sort);
    res.json({
      movies: results,
      source,
      updatedAt,
      region: configuration.region,
      missingKeys: configuration.missingKeys,
      refreshMinutes: 30,
    });
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error.message);
  res.status(error.statusCode || 500).json({ message: error.message || "Could not load movies. Please try again." });
});

if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log("Connected to MongoDB"))
    .catch((error) => console.error("MongoDB connection failed; serving sample data instead:", error.message));
}

app.listen(port, () => {
  console.log(`ReelFinder API listening on http://localhost:${port}`);
});
