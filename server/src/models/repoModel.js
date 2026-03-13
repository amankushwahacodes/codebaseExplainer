import mongoose from "mongoose";

const repoSchema = new mongoose.Schema(
  {
    repoUrl:         { type: String },
    owner:           { type: String },
    name:            { type: String },
    description:     { type: String },
    language:        { type: String },
    stars:           { type: Number },
    status: {
      type: String,
      enum: ["pending", "analyzing", "completed", "failed"],
      default: "pending",
    },

    // ── new fields for caching ──────────────────────────────
    stats:           { type: Object, default: {} },
    hubAnalysis:     { type: Array,  default: [] },
    clusterAnalysis: { type: Array,  default: [] },
    architecture:    { type: Object, default: {} },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Repo", repoSchema);