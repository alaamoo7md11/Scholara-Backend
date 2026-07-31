const SavedScholarship = require("../models/SavedScholarship");
const Scholarship = require("../models/Scholarship");

// @route   POST /api/saved/:scholarshipId
// @access  Private
const saveScholarship = async (req, res) => {
  try {
    const scholarship = await Scholarship.findById(req.params.scholarshipId);
    if (!scholarship) {
      return res.status(404).json({ message: "Scholarship not found" });
    }

    // Check if already saved
    const alreadySaved = await SavedScholarship.findOne({
      userId: req.user._id,
      scholarshipId: req.params.scholarshipId,
    });

    if (alreadySaved) {
      return res.status(400).json({ message: "Scholarship already saved" });
    }

    await SavedScholarship.create({
      userId: req.user._id,
      scholarshipId: req.params.scholarshipId,
    });

    res.status(201).json({ message: "Scholarship saved successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   DELETE /api/saved/:scholarshipId
// @access  Private
const unsaveScholarship = async (req, res) => {
  try {
    const saved = await SavedScholarship.findOneAndDelete({
      userId: req.user._id,
      scholarshipId: req.params.scholarshipId,
    });

    if (!saved) {
      return res.status(404).json({ message: "Saved scholarship not found" });
    }

    res.json({ message: "Scholarship removed from saved" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   GET /api/saved
// @access  Private
const getSavedScholarships = async (req, res) => {
  try {
    const saved = await SavedScholarship.find({ userId: req.user._id })
      .populate("scholarshipId")
      .sort({ createdAt: -1 });

    const scholarships = saved.map((s) => s.scholarshipId);

    res.json({ count: scholarships.length, scholarships });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { saveScholarship, unsaveScholarship, getSavedScholarships };
