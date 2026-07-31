const User = require("../models/User");

// @route   GET /api/users/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const {
      name,
      age,
      country,
      educationLevel,
      major,
      gpa,
      languages,
      skills,
      certificates,
      researchPapers,
      experience,
      gender,
      fundingType,
      nationality,
    } = req.body;

    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (age) user.age = age;
    if (country) user.country = country;
    if (educationLevel) user.educationLevel = educationLevel;
    if (major) user.major = major;
    if (gpa !== undefined) user.gpa = gpa;
    if (languages) user.languages = languages;
    if (skills) user.skills = skills;
    if (certificates) user.certificates = certificates;
    if (researchPapers) user.researchPapers = researchPapers;
    if (experience) user.experience = experience;
    if (gender) user.gender = gender;
    if (fundingType) user.fundingType = fundingType;
    if (nationality) user.nationality = nationality;

    // Check if all required profile fields are present
    const isCompleted =
      user.age != null &&
      !!user.country &&
      !!user.educationLevel &&
      !!user.major &&
      user.gpa != null &&
      Array.isArray(user.languages) &&
      user.languages.length > 0;

    user.profileCompleted = !!isCompleted;

    const updatedUser = await user.save();

    res.json({
      message: "Profile updated successfully",
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        age: updatedUser.age,
        country: updatedUser.country,
        educationLevel: updatedUser.educationLevel,
        major: updatedUser.major,
        gpa: updatedUser.gpa,
        languages: updatedUser.languages,
        skills: updatedUser.skills,
        certificates: updatedUser.certificates,
        researchPapers: updatedUser.researchPapers,
        experience: updatedUser.experience,
        gender: updatedUser.gender,
        fundingType: updatedUser.fundingType,
        nationality: updatedUser.nationality,
        cvUrl: updatedUser.cvUrl,
        profileCompleted: updatedUser.profileCompleted,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { getProfile, updateProfile };
