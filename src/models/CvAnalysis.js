const mongoose = require("mongoose");

const cvAnalysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    cvUrl: {
      type: String,
      required: true,
    },

    // CV analysis result from AI model
    score: { type: Number, min: 0, max: 100 },
    summary: { type: String },
    suggestions: {
      highPriority: [{ type: String }],
      mediumPriority: [{ type: String }],
      lowPriority: [{ type: String }],
    },

    // Status to handle async CV analysis (AI processing takes time)
    status: {
      type: String,
      enum: ["processing", "completed", "failed"],
      default: "processing",
    },

    // Flexible field to store any extra data the AI model returns
    // without needing to modify the schema
    extractedData: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CvAnalysis", cvAnalysisSchema);
