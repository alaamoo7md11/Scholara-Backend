const mongoose = require("mongoose");
const User = require("../models/User");
const Recommendation = require("../models/Recommendation");

const FLASK_RECOMMEND_URL = "https://scholara-ai.onrender.com/recommend";

// @route   POST /api/recommendations
// @access  Private
const generateRecommendations = async (req, res) => {
  try {
    if (!req.user.profileCompleted) {
      return res.status(400).json({
        message:
          "Please complete your profile before generating recommendations",
      });
    }

    const user = await User.findById(req.user._id).select(
      "age country educationLevel major gpa languages fundingType gender nationality",
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const flaskBody = {
      fundingType: user.fundingType || "Fully",
      nationality: user.nationality || user.country,
      gender: user.gender || "Both",
      country: user.country,
      degree: user.educationLevel,
      major: user.major,
      age: user.age,
      gpa: user.gpa,
    };

    let flaskRes;
    try {
      flaskRes = await fetch(FLASK_RECOMMEND_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(flaskBody),
      });
    } catch {
      // Retry once after 3 seconds
      try {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        flaskRes = await fetch(FLASK_RECOMMEND_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(flaskBody),
        });
      } catch {
        return res.status(502).json({
          message:
            "Recommendation service is currently unavailable. Please try again in a few moments.",
        });
      }
    }

    if (!flaskRes.ok) {
      return res.status(502).json({
        message: "AI service unavailable, please try again later",
      });
    }

    const data = await flaskRes.json();
    const results = data.recommendations || [];

    await Recommendation.deleteMany({ userId: req.user._id });

    if (results.length > 0) {
      const docs = results.map((rec) => ({
        userId: req.user._id,
        scholarshipId: rec.scholarshipId
          ? new mongoose.Types.ObjectId(rec.scholarshipId)
          : null,
        compatibilityScore: Math.min(Math.round(rec.score), 100),
        matchLabel: (() => {
          const s = Math.min(Math.round(rec.score), 100);
          if (s >= 80) return "Excellent Match";
          if (s >= 60) return "Good Match";
          if (s >= 40) return "Fair Match";
          return "Low Match";
        })(),
        generatedAt: new Date(),
      }));
      await Recommendation.insertMany(docs);
    }

    res.json({
      message: "Recommendations generated successfully",
      count: results.length,
      recommendations: results.map((rec) => {
        const s = Math.min(Math.round(rec.score), 100);
        const { score, ...recWithoutScore } = rec;
        return {
          ...recWithoutScore,
          matchLabel:
            s >= 80
              ? "Excellent Match"
              : s >= 60
                ? "Good Match"
                : s >= 40
                  ? "Fair Match"
                  : "Low Match",
        };
      }),
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   GET /api/recommendations
// @access  Private
const getRecommendations = async (req, res) => {
  try {
    const results = await Recommendation.find({ userId: req.user._id })
      .populate(
        "scholarshipId",
        "title link fundingType location degree fieldsOfStudy deadline about criteria benefits",
      )
      .sort({ compatibilityScore: -1 });

    res.json({
      count: results.length,
      recommendations: results,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { generateRecommendations, getRecommendations };
