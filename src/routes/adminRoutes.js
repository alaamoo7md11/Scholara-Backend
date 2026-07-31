const express = require("express");
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  deleteUser,
  createAdmin,
  createScholarship,
  updateScholarship,
  deleteScholarship,
  getStats,
  getScholarshipStats,
} = require("../controllers/adminController");
const { protect, adminOnly } = require("../middlewares/authMiddleware");

// All admin routes require login + admin role
router.use(protect, adminOnly);

// Stats
router.get("/stats", getStats);

// Users
router.get("/users", getAllUsers);
router.get("/users/:id", getUserById);
router.delete("/users/:id", deleteUser);

// Create new admin
router.post("/create-admin", createAdmin);

// Scholarships
router.post("/scholarships", createScholarship);
router.put("/scholarships/:id", updateScholarship);
router.delete("/scholarships/:id", deleteScholarship);
router.get("/scholarships/:id/stats", getScholarshipStats);

module.exports = router;
