const mongoose = require("mongoose");

const scholarshipSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    link: { type: String, required: true },

    // Array because dataset has values like "Master; PhD" or "Bachelor; Master; PhD"
    degree: [{ type: String }],

    location: { type: String },

    // Array because dataset has multiple nationalities separated by ";"
    nationality: [{ type: String }],

    ageRequirement: { type: String }, // Stored as string e.g. "18 - 35"

    fundingType: {
      type: String,
      enum: ["Fully", "Partial", "Fully / Partial", "Unknown"],
    },

    gender: {
      type: String,
      enum: ["Male", "Female", "Both"],
      default: "Both",
    },

    language: { type: String, trim: true },

    deadline: { type: Date }, // Optional — 305 scholarships have no deadline

    fieldsOfStudy: [{ type: String }],

    criteria: [{ type: String }], // Merged from Criteria1→Criteria5 columns

    benefits: [{ type: String }], // Merged from Benefit1→Benefit5 columns

    // The most important field for the AI recommendation model
    embedding_text: { type: String },
    about: { type: String, default: null },
  },
  { timestamps: true },
);

// Index for search/filter APIs
scholarshipSchema.index({ title: "text", embedding_text: "text" });
scholarshipSchema.index({ fundingType: 1 });
scholarshipSchema.index({ deadline: 1 });

module.exports = mongoose.model("Scholarship", scholarshipSchema);
