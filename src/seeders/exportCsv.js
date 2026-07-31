/**
 * Export Script — Exports scholarships from MongoDB to CSV with _id column
 *
 * Usage:
 *   npm run export:csv
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Scholarship = require("../models/Scholarship");

const HEADERS = [
  "_id",
  "Title",
  "Link",
  "FundingType",
  "Nationality",
  "Age",
  "Gender",
  "Location",
  "Degree",
  "Deadline",
  "FieldsOfStudy",
  "Criteria1",
  "Criteria2",
  "Criteria3",
  "Criteria4",
  "Criteria5",
  "Benefit1",
  "Benefit2",
  "Benefit3",
  "Benefit4",
  "Benefit5",
  "embedding_text",
  "about",
];

const escapeCsv = (value) => {
  const str = value == null ? "" : String(value);
  return `"${str.replace(/"/g, '""')}"`;
};

const joinArray = (arr) => (Array.isArray(arr) ? arr.join("; ") : "");

const padToFive = (arr) => {
  const items = Array.isArray(arr) ? [...arr] : [];
  while (items.length < 5) items.push("");
  return items.slice(0, 5);
};

const formatDeadline = (date) => {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const scholarshipToRow = (doc) => {
  const criteria = padToFive(doc.criteria);
  const benefits = padToFive(doc.benefits);

  return [
    doc._id.toString(),
    doc.title ?? "",
    doc.link ?? "",
    doc.fundingType ?? "",
    joinArray(doc.nationality),
    doc.ageRequirement ?? "",
    doc.gender ?? "",
    doc.location ?? "",
    joinArray(doc.degree),
    formatDeadline(doc.deadline),
    joinArray(doc.fieldsOfStudy),
    criteria[0],
    criteria[1],
    criteria[2],
    criteria[3],
    criteria[4],
    benefits[0],
    benefits[1],
    benefits[2],
    benefits[3],
    benefits[4],
    doc.embedding_text ?? "",
    doc.about ?? "",
  ];
};

const run = async () => {
  await connectDB();

  const scholarships = await Scholarship.find({}).sort({ createdAt: 1 });
  const lines = [HEADERS.map(escapeCsv).join(",")];

  for (const doc of scholarships) {
    lines.push(scholarshipToRow(doc).map(escapeCsv).join(","));
  }

  const outputPath = path.join(__dirname, "../../data/scholarships.csv");
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, lines.join("\n") + "\n", "utf8");

  console.log(
    `✅ Exported ${scholarships.length} scholarships to ${outputPath}`,
  );

  await mongoose.disconnect();
  process.exit(0);
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
