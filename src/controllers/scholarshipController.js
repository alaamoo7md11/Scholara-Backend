const Scholarship = require("../models/Scholarship");
const ScholarshipView = require("../models/ScholarshipView");

// @route   GET /api/scholarships
// @access  Private
// @desc    Get all scholarships with filter + search + pagination
const getScholarships = async (req, res) => {
  try {
    const {
      search,
      fundingType,
      degree,
      location,
      gender,
      deadlineWithin,
      page = 1,
      limit = 10,
    } = req.query;

    const matchStage = {};

    if (search) {
      matchStage.$or = [
        { title: { $regex: search, $options: "i" } },
        { embedding_text: { $regex: search, $options: "i" } },
      ];
    }

    if (fundingType) {
      matchStage.fundingType = fundingType;
    }

    if (degree) {
      matchStage.degree = { $elemMatch: { $regex: new RegExp(degree, "i") } };
    }

    if (location) {
      matchStage.location = { $regex: location, $options: "i" };
    }

    if (gender) {
      matchStage.gender = gender;
    }

    const now = new Date();
    if (deadlineWithin) {
      const days =
        deadlineWithin === "1month"
          ? 30
          : deadlineWithin === "3months"
            ? 90
            : deadlineWithin === "6months"
              ? 180
              : null;

      if (days) {
        const future = new Date();
        future.setDate(future.getDate() + days);
        matchStage.deadline = { $gte: now, $lte: future };
      } else {
        matchStage.deadline = { $gte: now };
      }
    } else {
      matchStage.deadline = { $gte: now };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const pipeline = [{ $match: matchStage }];

    // If filtering by degree, add a field to sort exact-only matches first
    if (degree) {
      pipeline.push({
        $addFields: {
          degreeMatchScore: {
            $cond: {
              if: {
                $and: [
                  { $eq: [{ $size: "$degree" }, 1] },
                  {
                    $regexMatch: {
                      input: { $arrayElemAt: ["$degree", 0] },
                      regex: degree,
                      options: "i",
                    },
                  },
                ],
              },
              then: 0,
              else: 1,
            },
          },
        },
      });
      pipeline.push({ $sort: { degreeMatchScore: 1, createdAt: -1 } });
    } else {
      pipeline.push({ $sort: { createdAt: -1 } });
    }

    // Count total before pagination
    const countPipeline = [...pipeline, { $count: "total" }];
    const countResult = await Scholarship.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    // Add pagination
    pipeline.push({ $skip: skip });
    pipeline.push({ $limit: Number(limit) });

    // Remove the added degreeMatchScore field from response
    if (degree) {
      pipeline.push({ $unset: "degreeMatchScore" });
    }

    const scholarships = await Scholarship.aggregate(pipeline);

    res.json({
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      scholarships,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @route   GET /api/scholarships/:id
// @access  Private
// @desc    Get single scholarship by ID
const getScholarshipById = async (req, res) => {
  try {
    const scholarship = await Scholarship.findById(req.params.id);

    if (!scholarship) {
      return res.status(404).json({ message: "Scholarship not found" });
    }

    await ScholarshipView.create({
      scholarshipId: req.params.id,
      userId: req.user._id,
    });
    res.json(scholarship);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { getScholarships, getScholarshipById };
