const mongoose = require("mongoose");

const SubscriptionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  plan: { type: String, default: "free" },
  tokensAllocated: { type: Number, default: 1000 },
  tokensUsed: { type: Number, default: 0 },
  status: { type: String, enum: ["active", "inactive", "expired"], default: "active" },
  subscribedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date },
});

const Subscription = mongoose.model("Subscription", SubscriptionSchema);
module.exports = Subscription;

