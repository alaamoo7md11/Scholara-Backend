const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const experienceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    company: { type: String, required: true },
    years: { type: Number, required: true },
  },
  { _id: false },
);

const languageSchema = new mongoose.Schema(
  {
    language: { type: String, required: true },
    proficiency: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced", "Fluent"],
      required: true,
    },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    // Profile Info
    age: { type: Number },
    gender: { type: String, enum: ["Male", "Female"], default: null },
    country: { type: String },
    educationLevel: {
      type: String,
      enum: ["High School", "Bachelor", "Master", "PhD"],
    },
    major: { type: String },
    gpa: { type: Number, min: 0, max: 4 },
    fundingType: {
      type: String,
      enum: ["Fully", "Partial", "Fully / Partial", "Unknown"],
      default: "Fully",
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Both"],
      default: "Both",
    },
    nationality: {
      type: String,
      default: null,
    },
    languages: [languageSchema],
    skills: [{ type: String }],
    certificates: [{ type: String }],
    researchPapers: [{ type: String }],
    experience: [experienceSchema],
    cvUrl: { type: String },

    // Tracks if user completed their profile (needed for recommendation)
    profileCompleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Compare password method
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
