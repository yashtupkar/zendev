const express = require("express");
const { v4: uuidv4 } = require("uuid");
const LandingPage = require("../models/LandingPageSchema");
const ChatMessage = require("../models/ChatMessageSchema");
const generateLandingPage = require("../services/LandingPageGenerator");
const authMiddleware = require("../middleWares/authMiddleware");
const {
  checkUserTokens,
  deductUserTokens,
} = require("../utils/userTokenManager");

const router = express.Router();

// Generate landing page (streaming)
router.post("/generate", authMiddleware, async (req, res) => {
  try {
    const { prompt, sessionId } = req.body;
    const userId = req.user._id || req.user.id;

    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    // Check user tokens
    const tokenCheck = await checkUserTokens(userId);
    if (!tokenCheck.success) {
      return res.status(tokenCheck.error.status).json({
        error: tokenCheck.error.message,
        data: tokenCheck.error.data,
      });
    }

    const currentSessionId = sessionId || uuidv4();

    // Get conversation history
    const chatHistory = await ChatMessage.find({ sessionId: currentSessionId })
      .sort({ createdAt: 1 })
      .limit(20);

    const conversationHistory = chatHistory.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    // Save user message
    const userMessage = new ChatMessage({
      sessionId: currentSessionId,
      userId: userId,
      role: "user",
      content: prompt,
    });
    await userMessage.save();

    // Set up streaming response
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");

    let fullHtmlContent = "";
    let introContent = "";
    let introComplete = false;
    let introSaved = false;

    try {
      // Send sessionId first
      res.write(`data: ${JSON.stringify({ sessionId: currentSessionId })}\n\n`);

      // Generate landing page with streaming
      const result = await generateLandingPage(
        prompt,
        conversationHistory,
        true,
        async (chunk) => {
          // Check if chunk contains an error
          if (chunk.error) {
            console.error("Generation error in stream:", chunk.error);
            res.write(
              `data: ${JSON.stringify({ 
                error: chunk.error,
                details: chunk.details || "Failed to generate landing page"
              })}\n\n`
            );
            res.end();
            return;
          }

          // Handle intro content - only send when complete to avoid repeated updates
          if (chunk.intro !== undefined) {
            introContent = chunk.intro || introContent;
            introComplete = chunk.introComplete || false;
            
            // Only send intro to frontend when it's complete
            if (introComplete) {
              res.write(
                `data: ${JSON.stringify({
                  intro: introContent,
                  introComplete: true,
                })}\n\n`
              );
            }
          }

          // Handle HTML content
          if (chunk.isHtml && chunk.html) {
            fullHtmlContent = chunk.html;
            res.write(
              `data: ${JSON.stringify({
                content: chunk.content,
                fullContent: chunk.fullContent,
                isHtml: true,
              })}\n\n`
            );
          } else if (chunk.html) {
            // Final HTML content
            fullHtmlContent = chunk.html;
          }

          if (chunk.done) {
            // Save landing page (but NOT the success message to chat)
            try {
              await LandingPage.findOneAndUpdate(
                { sessionId: currentSessionId },
                {
                  sessionId: currentSessionId,
                  userId: userId,
                  title: prompt.substring(0, 50) + "...",
                  htmlContent: fullHtmlContent,
                  updatedAt: Date.now(),
                },
                { upsert: true, new: true }
              );

              // Save intro message to chat only once (if exists and not already saved)
              if (introContent && introContent.trim() && !introSaved && introComplete) {
                introSaved = true;
                const introMessage = new ChatMessage({
                  sessionId: currentSessionId,
                  userId: userId,
                  role: "assistant",
                  content: introContent.trim(),
                });
                await introMessage.save();
              }

              // Deduct tokens (estimate)
              const estimatedTokens = Math.ceil(fullHtmlContent.length / 4);
              await deductUserTokens(
                userId,
                tokenCheck.subscription,
                estimatedTokens
              );
            } catch (saveError) {
              console.error("Error saving landing page:", saveError);
            }

            res.write(`data: ${JSON.stringify({ done: true, sessionId: currentSessionId })}\n\n`);
            res.end();
          }
        }
      );

      // Check if generateLandingPage returned null (error occurred) or an error object
      if (result === null) {
        // Error was already handled via onStream callback
        return;
      }
      if (result && result.error) {
        console.error("Generation error:", result.error);
        res.write(
          `data: ${JSON.stringify({ 
            error: result.error,
            details: result.details || "Failed to generate landing page"
          })}\n\n`
        );
        res.end();
        return;
      }
    } catch (error) {
      console.error("Stream generation error:", error);
      const errorMessage = error.message || "Stream error occurred";
      res.write(
        `data: ${JSON.stringify({ error: errorMessage })}\n\n`
      );
      res.end();
    }
  } catch (error) {
    console.error("Generate landing page error:", error);
    // If headers have already been sent (streaming started), send error via stream
    if (res.headersSent) {
      res.write(
        `data: ${JSON.stringify({ 
          error: error.message || "Failed to generate landing page",
          details: "An error occurred during generation"
        })}\n\n`
      );
      res.end();
    } else {
      res.status(500).json({ error: "Failed to generate landing page" });
    }
  }
});

// Get landing page by sessionId
router.get("/:sessionId", authMiddleware, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user._id || req.user.id;

    const landingPage = await LandingPage.findOne({
      sessionId,
      userId,
    });

    if (!landingPage) {
      return res.status(404).json({ error: "Landing page not found" });
    }

    res.json(landingPage);
  } catch (error) {
    console.error("Get landing page error:", error);
    res.status(500).json({ error: "Failed to get landing page" });
  }
});

// Update landing page HTML
router.put("/:sessionId", authMiddleware, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { htmlContent, title } = req.body;
    const userId = req.user._id || req.user.id;

    if (!htmlContent) {
      return res.status(400).json({ error: "HTML content is required" });
    }

    const landingPage = await LandingPage.findOneAndUpdate(
      { sessionId, userId },
      {
        htmlContent,
        title: title || "Untitled Landing Page",
        updatedAt: Date.now(),
      },
      { new: true, upsert: true }
    );

    res.json(landingPage);
  } catch (error) {
    console.error("Update landing page error:", error);
    res.status(500).json({ error: "Failed to update landing page" });
  }
});

// Get all user's landing pages
router.get("/user/:userId", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id || req.user.id;

    // Ensure user can only access their own pages
    if (userId !== currentUserId.toString()) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    const landingPages = await LandingPage.find({ userId })
      .sort({ updatedAt: -1 })
      .select("sessionId title createdAt updatedAt");

    res.json(landingPages);
  } catch (error) {
    console.error("Get user landing pages error:", error);
    res.status(500).json({ error: "Failed to get landing pages" });
  }
});

// Delete landing page
router.delete("/:sessionId", authMiddleware, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user._id || req.user.id;

    const landingPage = await LandingPage.findOneAndDelete({
      sessionId,
      userId,
    });

    if (!landingPage) {
      return res.status(404).json({ error: "Landing page not found" });
    }

    // Also delete associated chat messages
    await ChatMessage.deleteMany({ sessionId });

    res.json({ message: "Landing page deleted successfully" });
  } catch (error) {
    console.error("Delete landing page error:", error);
    res.status(500).json({ error: "Failed to delete landing page" });
  }
});

module.exports = router;
