import mongoose from "mongoose";

const movieSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, unique: true, trim: true },
    year: { type: Number, required: true },
    imdbRating: { type: Number, required: true, min: 0, max: 10 },
    language: { type: String, required: true },
    genres: { type: [String], default: [] },
    platform: { type: String, required: true },
    imdbId: { type: String, required: true },
    poster: { type: String, default: "" },
    description: { type: String, default: "" },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model("Movie", movieSchema);
