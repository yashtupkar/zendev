const axios = require("axios");
const { PassThrough } = require("stream");

/**
 * Landing Page Generator Service
 * Generates HTML landing pages with Tailwind CSS using OpenRouter API
 */
const generateLandingPage = async (
  userPrompt,
  conversationHistory = [],
  stream = false,
  onStream = null
) => {
  const API_KEY = process.env.OPENROUTER_API_KEY;

  if (!API_KEY) {
    console.error(
      "Error: Missing OPENROUTER_API_KEY in environment variables."
    );
    return {
      error: "API key is missing",
      details: "Please check your environment configuration",
    };
  }

  const API_URL = "https://openrouter.ai/api/v1/chat/completions";

  // Build conversation history
  let messages = [
    {
      role: "system",
      content: `You are an expert web developer specializing in creating beautiful, modern landing pages with HTML and Tailwind CSS.

Your task is to generate a complete, production-ready HTML landing page based on the user's requirements.

OUTPUT FORMAT:
1. First, provide an introduction message in the following format:
   INTRO_START:
   [Write a brief 2-3 line introduction in markdown format describing what you'll create, e.g., "I'll create a professional web developer portfolio landing page for you! This will include a modern hero section, showcase of your projects, skills section, and contact form."]
   INTRO_END:

2. Then, provide the complete HTML code:
   - Generate a complete, standalone HTML file
   - Use Tailwind CSS via CDN: <script src="https://cdn.tailwindcss.com"></script>
   - Include common landing page sections:
     * Hero section with compelling headline and CTA
     * Features/Benefits section
     * Pricing section (if applicable)
     * Testimonials section (if applicable)
     * Call-to-action section
     * Footer
   - Make it fully responsive (mobile-first approach)
   - Use modern, professional design with good spacing and typography
   - Include smooth animations and transitions where appropriate
   - Ensure accessibility (proper semantic HTML, alt tags, etc.)
   - Use Tailwind utility classes exclusively for styling
   - Start with <!DOCTYPE html> and end with </html>
   - Include all necessary Tailwind CDN links in the <head>
   - Do not include markdown code blocks around the HTML
   - The HTML should be ready to use immediately - no additional setup required

IMPORTANT: The intro should be brief (2-3 lines) and in markdown format. The HTML code should follow immediately after INTRO_END without any additional explanations.`,
    },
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
  };

  const axiosConfig = {
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "HTTP-Referer": "https://landing-page-generator.com",
      "X-Title": "Landing Page Generator",
      "Content-Type": "application/json",
    },
  };

  try {
    if (stream) {
      return await handleStreamingResponse(
        API_URL,
        requestConfig,
        axiosConfig,
        onStream
      );
    } else {
      return await handleNonStreamingResponse(
        API_URL,
        requestConfig,
        axiosConfig
      );
    }
  } catch (error) {
    console.error("Landing Page Generator Error:", {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });

    let errorMessage = "Failed to generate landing page. Please try again.";
    if (error.code === "ECONNABORTED") {
      errorMessage = "Request timeout. Please try again.";
    } else if (error.response?.status === 429) {
      errorMessage = "Rate limit exceeded. Please wait a moment.";
    } else if (error.response?.status === 401) {
      errorMessage = "Authentication failed. Please contact support.";
    }

    return {
      error: errorMessage,
      details: "Failed to process AI response",
    };
  }
};

async function handleStreamingResponse(
  apiUrl,
  requestConfig,
  axiosConfig,
  onStream
) {
  const responseStream = new PassThrough();
  let fullResponse = "";
  let buffer = "";
  let introContent = "";
  let htmlContent = "";
  let inIntro = false;
  let introComplete = false;

  try {
    const response = await axios.post(
      apiUrl,
      { ...requestConfig, stream: true },
      { ...axiosConfig, responseType: "stream" }
    );

    response.data.on("data", (chunk) => {
      try {
        buffer += chunk.toString();
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmedLine = line.trim();

          if (
            !trimmedLine ||
            trimmedLine.startsWith(": OPENROUTER PROCESSING")
          ) {
            continue;
          }

          if (trimmedLine.startsWith("data: ")) {
            const message = trimmedLine.replace(/^data: /, "");

            if (message === "[DONE]") {
              if (onStream) {
                onStream({
                  done: true,
                  content: fullResponse,
                  intro: introContent,
                  html: htmlContent,
                });
              }
              responseStream.end();
              return;
            }

            try {
              const parsed = JSON.parse(message);
              const content = parsed.choices?.[0]?.delta?.content || "";

              if (content) {
                fullResponse += content;

                // Parse intro and HTML content
                // First, check if we have both markers in the full response
                if (
                  fullResponse.includes("INTRO_START:") &&
                  fullResponse.includes("INTRO_END:")
                ) {
                  if (!introComplete) {
                    const introMatch = fullResponse.match(
                      /INTRO_START:\s*(.*?)\s*INTRO_END:/s
                    );
                    if (introMatch) {
                      introContent = introMatch[1].trim();
                      introComplete = true;
                      htmlContent = fullResponse.split("INTRO_END:")[1] || "";
                      if (onStream && introContent) {
                        onStream({ intro: introContent, introComplete: true });
                      }
                      if (onStream && htmlContent) {
                        onStream({
                          content: htmlContent,
                          fullContent: fullResponse,
                          html: htmlContent,
                          isHtml: true,
                        });
                      }
                    }
                  } else {
                    // Intro complete, just collect HTML
                    htmlContent += content;
                    if (onStream) {
                      onStream({
                        content,
                        fullContent: fullResponse,
                        html: htmlContent,
                        isHtml: true,
                      });
                    }
                  }
                } else if (fullResponse.includes("INTRO_START:")) {
                  // We have INTRO_START but not INTRO_END yet
                  if (!inIntro) {
                    inIntro = true;
                    const parts = fullResponse.split("INTRO_START:");
                    if (parts[1]) {
                      introContent = parts[1];
                    }
                  } else {
                    // Continue collecting intro
                    const parts = fullResponse.split("INTRO_START:");
                    if (parts[1]) {
                      introContent = parts[1];
                    }
                  }
                  if (onStream && introContent) {
                    onStream({ intro: introContent, introComplete: false });
                  }
                } else if (introComplete) {
                  // Intro is complete, collect HTML
                  htmlContent += content;
                  if (onStream) {
                    onStream({
                      content,
                      fullContent: fullResponse,
                      html: htmlContent,
                      isHtml: true,
                    });
                  }
                }
                // If no INTRO_START found yet, we might be getting HTML directly (fallback)
                // In that case, we'll handle it in the end event

                responseStream.write(content);
              }
            } catch (parseError) {
              // Skip invalid JSON
            }
          }
        }
      } catch (error) {
        console.error("Stream processing error:", error);
      }
    });

    response.data.on("end", () => {
      // Final parsing if needed
      if (!introComplete && fullResponse.includes("INTRO_START:")) {
        const introMatch = fullResponse.match(
          /INTRO_START:\s*(.*?)\s*INTRO_END:/s
        );
        if (introMatch) {
          introContent = introMatch[1].trim();
          htmlContent = fullResponse.split("INTRO_END:")[1] || "";
        } else {
          // If no INTRO_END found, treat everything as HTML
          htmlContent = fullResponse;
        }
      } else if (!introComplete) {
        // No intro found, treat everything as HTML
        htmlContent = fullResponse;
      }

      if (onStream) {
        onStream({
          done: true,
          content: fullResponse,
          intro: introContent,
          html: htmlContent,
        });
      }
      responseStream.end();
    });

    response.data.on("error", (error) => {
      console.error("Stream error:", error);
      if (onStream) {
        onStream({
          error: "Stream connection error occurred",
          details: error.message,
        });
      }
      responseStream.destroy(error);
    });

    return responseStream;
  } catch (error) {
    console.error("Streaming request error:", error);

    // If onStream callback exists, notify it about the error and don't throw
    // The route handler will handle the error via the callback
    if (onStream) {
      let errorMessage = "Failed to generate landing page. Please try again.";
      if (error.code === "ECONNABORTED") {
        errorMessage = "Request timeout. Please try again.";
      } else if (error.response?.status === 429) {
        errorMessage = "Rate limit exceeded. Please wait a moment.";
      } else if (error.response?.status === 401) {
        errorMessage = "Authentication failed. Please contact support.";
      }

      onStream({
        error: errorMessage,
        details: error.message || "Failed to process AI response",
      });

      // Return null to indicate error occurred (streaming mode)
      return null;
    }

    // If no onStream callback, throw the error (non-streaming mode)
    throw error;
  }
}

async function handleNonStreamingResponse(apiUrl, requestConfig, axiosConfig) {
  try {
    const response = await axios.post(apiUrl, requestConfig, axiosConfig);

    const content = response.data.choices?.[0]?.message?.content || "";

    // Extract HTML from response (remove markdown code blocks if present)
    let htmlContent = content.trim();
    if (htmlContent.startsWith("```html")) {
      htmlContent = htmlContent
        .replace(/^```html\n?/, "")
        .replace(/\n?```$/, "");
    } else if (htmlContent.startsWith("```")) {
      htmlContent = htmlContent.replace(/^```\n?/, "").replace(/\n?```$/, "");
    }

    return {
      content: htmlContent,
      usage: response.data.usage,
    };
  } catch (error) {
    console.error("Non-streaming request error:", error);
    throw error;
  }
}

module.exports = generateLandingPage;
