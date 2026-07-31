const mongoose = require("mongoose");

const recommendationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    scholarshipId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Scholarship",
      required: true,
    },
    compatibilityScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    // Tracks when this recommendation was generated
    // Useful to know if profile changed after last recommendation run
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// One user shouldn't have duplicate recommendations for the same scholarship
recommendationSchema.index({ userId: 1, scholarshipId: 1 }, { unique: true });
recommendationSchema.index({ userId: 1, compatibilityScore: -1 }); // Fetch top recommendations fast

module.exports = mongoose.model("Recommendation", recommendationSchema);
