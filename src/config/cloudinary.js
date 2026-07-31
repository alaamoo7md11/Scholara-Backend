const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const multer = require("multer");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "scholara_cvs",
    resource_type: "raw",
    format: async () => "pdf",
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === "application/pdf") {
    cb(null, true);
  } else {
    cb(new Error("Only PDF files are allowed"), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const cvUpload = (req, res, next) => {
  upload.single("cv")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          message: "File too large. Maximum size is 5MB",
        });
      }
      return res.status(400).json({ message: err.message });
    }
    if (err) {
      const message =
        err.message?.includes("Cloudinary") ||
        err.message?.includes("cloudinary")
          ? "CV upload failed. Please try again"
          : err.message;
      return res.status(400).json({ message });
    }
    next();
  });
};

module.exports = { cloudinary, cvUpload };
