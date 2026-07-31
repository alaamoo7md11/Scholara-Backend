const express = require("express");
const router = express.Router();

// @route   GET /api/health
// @access  Public
router.get("/", (req, res) => {
  res.json({ status: "ok" });
});

module.exports = router;
