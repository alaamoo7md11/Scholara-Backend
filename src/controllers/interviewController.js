const axios = require("axios");

const INTERVIEW_SERVICE_URL = process.env.INTERVIEW_SERVICE_URL;

// @route   POST /api/interview/start
// @access  Private
const startInterview = async (req, res) => {
  try {
    if (!req.body.scholarship) {
      return res.status(400).json({ message: "scholarship is required" });
    }

const token = req.headers.authorization?.replace("Bearer ", "");

    const response = await axios.post(
      `${INTERVIEW_SERVICE_URL}/interview/start`,
      {
        jwt_token: token,
        scholarship: req.body.scholarship,
        recommendations: req.body.recommendations || [{}],
      },
      { timeout: 120000 },
    );

    return res.status(200).json(response.data);
  } catch (error) {
    if (error.code === "ECONNABORTED") {
      return res
        .status(504)
        .json({ message: "Interview service timed out. Please try again." });
    }

    if (error.response) {
      return res.status(error.response.status).json({
        message: "Interview service error",
        details: error.response.data,
      });
    }

    if (error.request) {
      return res
        .status(502)
        .json({ message: "Could not reach interview service" });
    }

    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

// @route   POST /api/interview/answer
// @access  Private
const submitAnswer = async (req, res) => {
  try {
    if (!req.body.thread_id) {
      return res.status(400).json({ message: "thread_id is required" });
    }

    if (!req.body.answer) {
      return res.status(400).json({ message: "answer is required" });
    }

    const response = await axios.post(
      `${INTERVIEW_SERVICE_URL}/interview/answer`,
      {
        thread_id: req.body.thread_id,
        answer: req.body.answer,
      },
      { timeout: 120000 },
    );

    return res.status(200).json(response.data);
  } catch (error) {
    if (error.code === "ECONNABORTED") {
      return res
        .status(504)
        .json({ message: "Interview service timed out. Please try again." });
    }

    if (error.response) {
      if (error.response.status === 404) {
        return res
          .status(404)
          .json({ message: "Session not found or expired" });
      }
      return res.status(error.response.status).json({
        message: "Interview service error",
        details: error.response.data,
      });
    }

    if (error.request) {
      return res
        .status(502)
        .json({ message: "Could not reach interview service" });
    }

    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

// @route   GET /api/interview/health
// @access  Private
const checkHealth = async (req, res) => {
  try {
    const response = await axios.get(`${INTERVIEW_SERVICE_URL}/health`, {
      timeout: 120000,
    });

    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(502).json({ message: "Interview service unavailable" });
  }
};

module.exports = { startInterview, submitAnswer, checkHealth };
