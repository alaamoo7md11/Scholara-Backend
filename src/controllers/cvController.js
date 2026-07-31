const axios = require("axios");
const FormData = require("form-data");
const User = require("../models/User");
const CvAnalysis = require("../models/CvAnalysis");

// @route   POST /api/cv/upload
// @access  Private
const uploadCv = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const cvUrl = req.file.path || req.file.secure_url;
    if (!cvUrl) {
      return res
        .status(500)
        .json({ message: "CV upload failed. Please try again" });
    }

    const user = await User.findById(req.user._id);
    user.cvUrl = cvUrl;
    const updatedUser = await user.save();

    res.json({
      message: "CV uploaded successfully",
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        cvUrl: updatedUser.cvUrl,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   GET /api/cv/url
// @access  Private
const getCvUrl = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("cvUrl");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      cvUrl: user.cvUrl || null,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   POST /api/cv/analyze
// @access  Private
const analyzeCV = async (req, res) => {
  try {
    if (!req.user.profileCompleted) {
      return res
        .status(400)
        .json({ message: "Please complete your profile first" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Please upload a PDF file" });
    }

    const token = req.headers.authorization;
    const serviceUrl =
      process.env.CV_SERVICE_URL ||
      "https://cv-service-new1-production.up.railway.app";
    console.log("[CV Analyze] serviceUrl:", serviceUrl);
    console.log("[CV Analyze] token present:", !!req.headers.authorization);
    console.log("[CV Analyze] file size:", req.file?.size);

    // Build multipart/form-data payload from the in-memory buffer
    const form = new FormData();
    form.append("file", req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    let aiResponse;
    try {
      aiResponse = await axios.post(`${serviceUrl}/cv/analyze`, form, {
        headers: {
          ...form.getHeaders(),
          Authorization: token,
        },
        timeout: 180000, // 3 minutes — AI service can be slow
      });
    } catch (err) {
      if (err.code === "ECONNABORTED") {
        return res
          .status(504)
          .json({ message: "AI service timed out. Please try again." });
      }
      if (err.response) {
        return res.status(err.response.status).json({
          message: "AI service error",
          details: err.response.data,
        });
      }
      return res.status(502).json({ message: "Could not reach AI service" });
    }

    const aiData = aiResponse.data;
    const report = aiData.report || {};
    const feedback = report.prioritizedFeedback || [];

    // Fetch user to get their stored cvUrl
    const user = await User.findById(req.user._id).select("cvUrl");

    const analysis = await CvAnalysis.findOneAndUpdate(
      { userId: req.user._id },
      {
        userId: req.user._id,
        cvUrl: user.cvUrl,
        score: Math.min(Math.round((report.overallScore || 0) * 10), 100),
        summary: report.summary || "",
        suggestions: {
          highPriority: feedback
            .filter((f) => f.priority === "high")
            .map((f) => f.suggestion),
          mediumPriority: feedback
            .filter((f) => f.priority === "medium")
            .map((f) => f.suggestion),
          lowPriority: feedback
            .filter((f) => f.priority === "low")
            .map((f) => f.suggestion),
        },
        status: "completed",
        extractedData: aiData,
      },
      { upsert: true, new: true },
    );

    res.json(analysis);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   GET /api/cv/analysis
// @access  Private
const getCvAnalysis = async (req, res) => {
  try {
    const analysis = await CvAnalysis.findOne({ userId: req.user._id }).sort({
      createdAt: -1,
    });

    if (!analysis) {
      return res.status(404).json({ message: "No CV analysis found" });
    }

    res.json(analysis);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { uploadCv, getCvUrl, analyzeCV, getCvAnalysis };
