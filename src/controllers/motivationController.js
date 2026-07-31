const axios = require("axios");
const FormData = require("form-data");
const MotivationAnalysis = require("../models/MotivationAnalysis");

// @route   POST /api/motivation/analyze
// @access  Private
const analyzeMotivationLetter = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const serviceUrl = process.env.MOTIVATION_SERVICE_URL;

    // Build multipart/form-data payload from the in-memory buffer
    const form = new FormData();
    form.append("file", req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    const response = await axios.post(
      `${serviceUrl}/motivation/analyze`,
      form,
      {
        headers: {
          ...form.getHeaders(),
        },
        timeout: 120000, // 120 seconds — AI service can be slow
      },
    );

    // Save analysis record to DB (fire-and-forget, don't block the response)
    MotivationAnalysis.create({
      userId: req.user._id,
      score: response.data?.score,
      verdict: response.data?.verdict,
      status: "completed",
    }).catch(() => {}); // silently ignore DB errors

    return res.status(200).json(response.data);
  } catch (error) {
    // Axios timeout
    if (error.code === "ECONNABORTED") {
      MotivationAnalysis.create({
        userId: req.user._id,
        status: "failed",
      }).catch(() => {});
      return res
        .status(504)
        .json({ message: "AI service timed out. Please try again." });
    }

    // AI service returned an error response
    if (error.response) {
      MotivationAnalysis.create({
        userId: req.user._id,
        status: "failed",
      }).catch(() => {});
      return res.status(error.response.status).json({
        message: "AI service error",
        details: error.response.data,
      });
    }

    // Network / connection error
    if (error.request) {
      MotivationAnalysis.create({
        userId: req.user._id,
        status: "failed",
      }).catch(() => {});
      return res.status(502).json({ message: "Could not reach AI service" });
    }

    // Anything else
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

module.exports = { analyzeMotivationLetter };
