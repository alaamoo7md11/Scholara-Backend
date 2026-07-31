const express = require("express");
const router = express.Router();
const { getScholarships, getScholarshipById } = require("../controllers/scholarshipController");
const { protect } = require("../middlewares/authMiddleware");

router.get("/", protect, getScholarships);
router.get("/:id", protect, getScholarshipById);

module.exports = router;
