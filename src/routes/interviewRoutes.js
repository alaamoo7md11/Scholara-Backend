const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const {
  startInterview,
  submitAnswer,
  checkHealth,
} = require("../controllers/interviewController");

router.get("/health", checkHealth);
router.post("/start", protect, startInterview);
router.post("/answer", protect, submitAnswer);

module.exports = router;
