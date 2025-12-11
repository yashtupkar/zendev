const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Subscription = require("../models/Subscription");

const router = express.Router();

// Sign up
router.post("/sign-up", async (req, res) => {
  try {
    const { email, password, username } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Email and password are required." });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "Email already exists." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      email,
      password: hashedPassword,
      username: username || email.split("@")[0],
      isAccountVerified: true, // Skip email verification for simplicity
    });

    await newUser.save();

    // Create subscription for new user
    const subscription = new Subscription({
      userId: newUser._id,
      plan: "free",
      tokensAllocated: 1000,
      tokensUsed: 0,
      subscribedAt: new Date(),
      status: "active",
    });

    await subscription.save();
    newUser.subscription = subscription._id;
    await newUser.save();

    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    const safeUser = newUser.toObject();
    delete safeUser.password;

    res.status(201).json({
      message: "User registered successfully",
      token,
      user: safeUser,
    });
  } catch (error) {
    console.error("Sign-up error:", error);
    res
      .status(500)
      .json({ error: "Error registering user. Please try again." });
  }
});

// Sign in
router.post("/sign-in", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");

    if (
      !user ||
      !user.password ||
      !(await bcrypt.compare(password, user.password))
    ) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Ensure subscription exists
    if (!user.subscription) {
      const subscription = new Subscription({
        userId: user._id,
        plan: "free",
        tokensAllocated: 1000,
        tokensUsed: 0,
        subscribedAt: new Date(),
        status: "active",
      });

      await subscription.save();
      user.subscription = subscription._id;
      await user.save();
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    const safeUser = user.toObject();
    delete safeUser.password;

    res.json({
      message: "Login successful",
      token,
      userId: user._id,
      user: safeUser,
    });
  } catch (error) {
    console.error("Error during sign-in:", error);
    res.status(500).json({ error: "Error! Please try again." });
  }
});

// Google login
router.post("/google-login", async (req, res) => {
  const { sub, name, email, picture } = req.body;

  try {
    let user = await User.findOne({ email });

    if (!user) {
      // Create new user
      user = new User({
        googleId: sub,
        name,
        email,
        username: name || email.split("@")[0],
        avatar: picture,
        isAccountVerified: true,
      });

      await user.save();

      // Create subscription for new user
      const subscription = new Subscription({
        userId: user._id,
        plan: "free",
        tokensAllocated: 1000,
        tokensUsed: 0,
        subscribedAt: new Date(),
        status: "active",
      });

      await subscription.save();
      user.subscription = subscription._id;
      await user.save();
    } else {
      // Existing user — update Google info if not present
      if (!user.googleId) {
        user.googleId = sub;
        user.avatar = user.avatar || picture;
        user.name = user.name || name;
        user.username = user.username || name || email.split("@")[0];
        await user.save();
      }

      // If no subscription exists, create free one
      if (!user.subscription) {
        const subscription = new Subscription({
          userId: user._id,
          plan: "free",
          tokensAllocated: 1000,
          tokensUsed: 0,
          subscribedAt: new Date(),
          status: "active",
        });

        await subscription.save();
        user.subscription = subscription._id;
        await user.save();
      }
    }

    // Create JWT
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    const safeUser = user.toObject();
    delete safeUser.password;

    res.status(200).json({
      message: "Login successful",
      user: safeUser,
      token,
    });
  } catch (error) {
    console.error("Google login error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get user subscription/tokens info
router.get("/me", async (req, res) => {
  try {
    const token = req.header("Authorization")?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id || decoded._id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const subscription = await Subscription.findOne({
      userId,
      status: "active",
    });

    const safeUser = user.toObject();
    delete safeUser.password;

    res.json({
      user: safeUser,
      subscription: subscription
        ? {
            plan: subscription.plan,
            tokensAllocated: subscription.tokensAllocated,
            tokensUsed: subscription.tokensUsed,
            remainingTokens:
              subscription.tokensAllocated - subscription.tokensUsed,
            status: subscription.status,
          }
        : null,
    });
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({ error: "Invalid or expired token" });
    }
    console.error("Get user info error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
