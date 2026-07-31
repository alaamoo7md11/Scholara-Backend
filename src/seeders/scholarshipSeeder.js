/**
 * Seeder Script — Imports scholarships from CSV into MongoDB
 *
 * Usage:
 *   node src/seeders/scholarshipSeeder.js          → imports data
 *   node src/seeders/scholarshipSeeder.js --delete  → clears all scholarships
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const csv = require("csvtojson");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Scholarship = require("../models/Scholarship");

const parseArray = (value) => {
  if (!value || value === "Null" || value === "NaN") return [];
  return value
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
};

const run = async () => {
  await connectDB();

  // --delete flag clears all scholarships
  if (process.argv[2] === "--delete") {
    await Scholarship.deleteMany({});
    console.log("All scholarships deleted.");
    process.exit(0);
  }

  const csvFilePath = path.join(__dirname, "../../data/scholarships.csv");

  if (!fs.existsSync(csvFilePath)) {
    console.error(`CSV file not found at: ${csvFilePath}`);
    console.error("Put your CSV in the /data folder as scholarships.csv");
    process.exit(1);
  }

  const rows = await csv().fromFile(csvFilePath);

  const scholarships = rows
    .filter((row) => row.Title && row.Title.trim() !== "")
    .map((row) => {
      // Merge Criteria1→Criteria5 into one array, drop empty/null
      const criteria = [
        row.Criteria1,
        row.Criteria2,
        row.Criteria3,
        row.Criteria4,
        row.Criteria5,
      ].filter((v) => v && v !== "NaN" && v !== "Null");

      // Merge Benefit1→Benefit5 into one array, drop empty/null
      const benefits = [
        row.Benefit1,
        row.Benefit2,
        row.Benefit3,
        row.Benefit4,
        row.Benefit5,
      ].filter((v) => v && v !== "NaN" && v !== "Null");

      return {
        title: row.Title,
        link: row.Link,
        fundingType: row.FundingType || "Unknown",
        nationality: parseArray(row.Nationality),
        ageRequirement: row.Age || null,
        gender: row.Gender || "Both",
        location: row.Location || null,
        degree: parseArray(row.Degree),
        deadline: (() => {
          if (!row.Deadline || row.Deadline.trim() === "") return null;
          // Handle DD/MM/YYYY format
          const parts = row.Deadline.trim().split("/");
          if (parts.length === 3) {
            const d = new Date(
              `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`,
            );
            return isNaN(d.getTime()) ? null : d;
          }
          // Fallback for other formats
          const d = new Date(row.Deadline);
          return isNaN(d.getTime()) ? null : d;
        })(),
        fieldsOfStudy: parseArray(row.FieldsOfStudy),
        criteria,
        benefits,
        embedding_text: row.embedding_text || null,
        about: row.about || null,
      };
    });

  await Scholarship.deleteMany({}); // Clear before re-seeding to avoid duplicates
  await Scholarship.insertMany(scholarships);

  console.log(`✅ ${scholarships.length} scholarships imported successfully.`);
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
