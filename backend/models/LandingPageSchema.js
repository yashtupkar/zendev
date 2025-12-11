const mongoose = require("mongoose");

const LandingPageSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, default: "Untitled Landing Page" },
  htmlContent: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Update the updatedAt field before saving
LandingPageSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

const LandingPage = mongoose.model("LandingPage", LandingPageSchema);
module.exports = LandingPage;

