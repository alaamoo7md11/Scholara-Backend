const MotivationAnalysis = require("../models/MotivationAnalysis");
const User = require("../models/User");
const Scholarship = require("../models/Scholarship");
const Recommendation = require("../models/Recommendation");
const CvAnalysis = require("../models/CvAnalysis");
const SavedScholarship = require("../models/SavedScholarship");
const ScholarshipView = require("../models/ScholarshipView");
// ─── Users Management ────────────────────────────────────────────────────────

// @route   GET /api/admin/users
// @access  Admin
const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const filter = { role: "user" };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;
    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .select("-password")
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    res.json({
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      users,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   GET /api/admin/users/:id
// @access  Admin
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   DELETE /api/admin/users/:id
// @access  Admin
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.role === "admin") {
      return res
        .status(400)
        .json({ message: "Cannot delete an admin account" });
    }

    // Hard delete user and all related data
    await User.findByIdAndDelete(req.params.id);
    await Recommendation.deleteMany({ userId: req.params.id });
    await CvAnalysis.deleteMany({ userId: req.params.id });
    await SavedScholarship.deleteMany({ userId: req.params.id });

    res.json({ message: "User and all related data deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── Admin Management ────────────────────────────────────────────────────────

// @route   POST /api/admin/create-admin
// @access  Admin
const createAdmin = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ message: "Name, email and password are required" });
  }

  if (password.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters" });
  }

  try {
    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "Email already in use" });

    const admin = await User.create({ name, email, password, role: "admin" });

    res.status(201).json({
      message: "Admin account created successfully",
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── Scholarships Management ─────────────────────────────────────────────────

// @route   POST /api/admin/scholarships
// @access  Admin
const createScholarship = async (req, res) => {
  try {
    const scholarship = await Scholarship.create(req.body);
    res
      .status(201)
      .json({ message: "Scholarship created successfully", scholarship });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   PUT /api/admin/scholarships/:id
// @access  Admin
const updateScholarship = async (req, res) => {
  try {
    const scholarship = await Scholarship.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true },
    );
    if (!scholarship)
      return res.status(404).json({ message: "Scholarship not found" });
    res.json({ message: "Scholarship updated successfully", scholarship });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   DELETE /api/admin/scholarships/:id
// @access  Admin
const deleteScholarship = async (req, res) => {
  try {
    const scholarship = await Scholarship.findByIdAndDelete(req.params.id);
    if (!scholarship)
      return res.status(404).json({ message: "Scholarship not found" });

    // Clean up related data
    await Recommendation.deleteMany({ scholarshipId: req.params.id });
    await SavedScholarship.deleteMany({ scholarshipId: req.params.id });

    res.json({ message: "Scholarship deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── Stats ───────────────────────────────────────────────────────────────────

// @route   GET /api/admin/stats
// @access  Admin
const getStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalMotivationLetters,
      totalRecommendations,
      totalCvAnalyses,
    ] = await Promise.all([
      User.countDocuments({ role: "user" }),
      MotivationAnalysis.countDocuments({ status: "completed" }),
      Recommendation.countDocuments(),
      CvAnalysis.countDocuments({ status: "completed" }),
    ]);

    res.json({
      totalUsers,
      totalMotivationLetters,
      totalRecommendations,
      totalCvAnalyses,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   GET /api/admin/scholarships/:id/stats
// @access  Admin
const getScholarshipStats = async (req, res) => {
  try {
    const { id } = req.params;

    const scholarship = await Scholarship.findById(id);
    if (!scholarship)
      return res.status(404).json({ message: "Scholarship not found" });

    const [totalViews, totalSaves, recommendations] = await Promise.all([
      ScholarshipView.countDocuments({ scholarshipId: id }),
      SavedScholarship.countDocuments({ scholarshipId: id }),
      Recommendation.find({ scholarshipId: id }).populate(
        "userId",
        "educationLevel country gender",
      ),
    ]);

    const totalRecommendations = recommendations.length;

    // Build breakdowns from users who got this scholarship recommended
    const byDegree = {};
    const byCountry = {};
    const byGender = {};

    recommendations.forEach(({ userId: user }) => {
      if (!user) return;
      if (user.educationLevel)
        byDegree[user.educationLevel] =
          (byDegree[user.educationLevel] || 0) + 1;
      if (user.country)
        byCountry[user.country] = (byCountry[user.country] || 0) + 1;
      if (user.gender) byGender[user.gender] = (byGender[user.gender] || 0) + 1;
    });

    res.json({
      totalViews,
      totalSaves,
      totalRecommendations,
      breakdowns: { byDegree, byCountry, byGender },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  deleteUser,
  createAdmin,
  createScholarship,
  updateScholarship,
  deleteScholarship,
  getStats,
  getScholarshipStats,
};
