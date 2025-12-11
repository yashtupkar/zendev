const express = require("express");
const ChatMessage = require("../models/ChatMessageSchema");
const chatResponse = require("../services/ChatService");
const authMiddleware = require("../middleWares/authMiddleware");
const { checkUserTokens, deductUserTokens } = require("../utils/userTokenManager");

const router = express.Router();

// Send chat message
router.post("/message", authMiddleware, async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    const userId = req.user._id || req.user.id;

    if (!message || !sessionId) {
      return res.status(400).json({ error: "Message and sessionId are required" });
    }

    // Check user tokens
    const tokenCheck = await checkUserTokens(userId);
    if (!tokenCheck.success) {
      return res.status(tokenCheck.error.status).json({
        error: tokenCheck.error.message,
      });
    }

    // Get conversation history
    const chatHistory = await ChatMessage.find({ sessionId })
      .sort({ createdAt: 1 })
      .limit(20);

    const conversationHistory = chatHistory.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    // Save user message
    const userMessage = new ChatMessage({
      sessionId,
      userId,
      role: "user",
      content: message,
    });
    await userMessage.save();

    // Get AI response
    const aiResponse = await chatResponse(message, conversationHistory, false);

    if (aiResponse.error) {
      return res.status(500).json({ error: aiResponse.error });
    }

    // Save assistant message
    const assistantMessage = new ChatMessage({
      sessionId,
      userId,
      role: "assistant",
      content: aiResponse.content,
    });
    await assistantMessage.save();

    // Deduct tokens
    if (aiResponse.usage) {
      const tokensUsed = aiResponse.usage.total_tokens || 0;
      await deductUserTokens(userId, tokenCheck.subscription, tokensUsed);
    }

    res.json({
      message: aiResponse.content,
      usage: aiResponse.usage,
    });
  } catch (error) {
    console.error("Chat message error:", error);
    res.status(500).json({ error: "Failed to process chat message" });
  }
});

// Get chat history for session
router.get("/:sessionId", authMiddleware, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user._id || req.user.id;

    const messages = await ChatMessage.find({
      sessionId,
      userId,
    })
      .sort({ createdAt: 1 })
      .select("role content createdAt");

    res.json(messages);
  } catch (error) {
    console.error("Get chat history error:", error);
    res.status(500).json({ error: "Failed to get chat history" });
  }
});

module.exports = router;

