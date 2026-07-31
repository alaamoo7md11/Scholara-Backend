const mongoose = require("mongoose");

const motivationAnalysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    score: { type: Number },
    verdict: { type: String }, // "Needs work" | "Good" | "Excellent"
    status: {
      type: String,
      enum: ["completed", "failed"],
      default: "completed",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("MotivationAnalysis", motivationAnalysisSchema);
