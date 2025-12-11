const axios = require("axios");

/**
 * Chat Service for landing page refinement
 * Simplified version for chat interactions
 */
const chatResponse = async (userPrompt, conversationHistory = [], stream = false) => {
  const API_KEY = process.env.OPENROUTER_API_KEY;

  if (!API_KEY) {
    return {
      error: "API key is missing",
      details: "Please check your environment configuration",
    };
  }

  const API_URL = "https://openrouter.ai/api/v1/chat/completions";

  const systemPrompt = `You are a helpful AI assistant specialized in creating and refining landing pages. 
You help users improve their landing pages by suggesting changes, answering questions, and providing guidance on design and content.

Be concise, helpful, and focused on landing page optimization.`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...conversationHistory.map((msg) => ({
      role: msg.role,
      content: msg.content,
    })),
    { role: "user", content: userPrompt },
  ];

  const requestConfig = {
    model: "anthropic/claude-sonnet-4.5",
    messages: messages,
    temperature: 0.7,
    max_tokens: 2000,
    stream: stream,
  };

  const axiosConfig = {
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "HTTP-Referer": "https://landing-page-generator.com",
      "X-Title": "Landing Page Chat",
      "Content-Type": "application/json",
    },
    timeout: 60000,
  };

  try {
    const response = await axios.post(API_URL, requestConfig, axiosConfig);

    if (stream) {
      return response.data;
    }

    return {
      content: response.data.choices?.[0]?.message?.content || "",
      usage: response.data.usage,
    };
  } catch (error) {
    console.error("Chat Service Error:", error.message);
    return {
      error: "Failed to process chat message",
      details: error.message,
    };
  }
};

module.exports = chatResponse;

