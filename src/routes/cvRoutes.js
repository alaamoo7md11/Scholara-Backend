const express = require("express");
const router = express.Router();
const multer = require("multer");
const {
  uploadCv,
  getCvUrl,
  analyzeCV,
  getCvAnalysis,
} = require("../controllers/cvController");
const { protect } = require("../middlewares/authMiddleware");
const { cvUpload } = require("../config/cloudinary");

// Multer instance for /analyze — memory only, PDF, 5 MB
const storage = multer.memoryStorage();
const cvAnalyzeUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are accepted"), false);
    }
  },
});

// Wrap multer to return clean 400 errors instead of throwing
const handleAnalyzeUpload = (req, res, next) => {
  cvAnalyzeUpload.single("file")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res
          .status(400)
          .json({ message: "File too large. Maximum size is 5MB." });
      }
      return res.status(400).json({ message: err.message });
    }
    if (err) {
      return res.status(400).json({ message: err.message });
    }
    next();
  });
};

// Existing routes — untouched
router.post("/upload", protect, cvUpload, uploadCv);
router.get("/url", protect, getCvUrl);

// New routes
router.post("/analyze", protect, handleAnalyzeUpload, analyzeCV);
router.get("/analysis", protect, getCvAnalysis);

module.exports = router;
