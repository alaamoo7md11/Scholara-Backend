const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

dotenv.config();
connectDB();

const app = express();

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:3001",
      "https://scholara-sigma.vercel.app",
    ],
    credentials: true,
  }),
);
app.use(express.json());

// Routes
app.use("/api/health", require("./routes/healthRoutes"));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/cv", require("./routes/cvRoutes"));
app.use("/api/scholarships", require("./routes/scholarshipRoutes"));
app.use("/api/saved", require("./routes/savedRoutes"));
app.use("/api/recommendations", require("./routes/recommendationRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/motivation", require("./routes/motivationRoutes"));
app.use("/api/interview", require("./routes/interviewRoutes"));

// Health check
app.get("/", (req, res) => {
  res.json({ message: "Scholara API is running" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
