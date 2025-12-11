const express = require("express");
const connectDB = require("./Database/DB-connection");
require("dotenv").config();
const cors = require("cors");
const authRoute = require("./routes/auth");
const landingPageRoute = require("./routes/landingPage");
const chatRoute = require("./routes/chat");

const app = express();
connectDB();

app.use(express.json());

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:3000",
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
    methods: "GET, POST, PUT, DELETE, OPTIONS",
    allowedHeaders:
      "Origin, X-Requested-With, Content-Type, Accept, Authorization",
  })
);

// Routes
app.use("/auth", authRoute);
app.use("/api/landing-page", landingPageRoute);
app.use("/api/chat", chatRoute);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "Landing Page Generator API is running" });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

