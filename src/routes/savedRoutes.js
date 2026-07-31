const express = require("express");
const router = express.Router();
const { saveScholarship, unsaveScholarship, getSavedScholarships } = require("../controllers/savedController");
const { protect } = require("../middlewares/authMiddleware");

router.get("/", protect, getSavedScholarships);
router.post("/:scholarshipId", protect, saveScholarship);
router.delete("/:scholarshipId", protect, unsaveScholarship);

module.exports = router;
