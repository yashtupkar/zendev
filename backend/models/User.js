const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, select: false },
  username: { type: String },
  googleId: { type: String, unique: true, sparse: true },
  name: { type: String },
  avatar: { type: String },
  createdAt: { type: Date, default: Date.now },
  subscription: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Subscription",
  },
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
  },
  isAccountVerified: {
    type: Boolean,
    default: false,
  },
});

const User = mongoose.model("User", UserSchema);
module.exports = User;

