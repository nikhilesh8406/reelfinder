import "dotenv/config";
import mongoose from "mongoose";
import Movie from "./models/Movie.js";
import { movies } from "./data/movies.js";

if (!process.env.MONGODB_URI) {
  console.error("Set MONGODB_URI in .env before seeding the database.");
  process.exitCode = 1;
} else {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    await Movie.deleteMany({});
    await Movie.insertMany(movies);
    console.log(`Seeded ${movies.length} movies.`);
  } catch (error) {
    console.error("Could not seed MongoDB:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
