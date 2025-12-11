import { useState, useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addMessage,
  updateLastMessage,
  setLoading,
} from "../redux/slices/chatSlice";
import {
  appendHtmlContent,
  setStreaming,
} from "../redux/slices/landingPageSlice";
import { landingPageAPI, chatAPI } from "../services/api";
import { Send, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";

// Helper function to filter out HTML/code from messages
const filterCodeFromMessage = (content) => {
  if (!content) return content;
  
  // Remove HTML tags and content
  let filtered = content.replace(/<[^>]*>/g, "");
  
  // Remove markdown code blocks
  filtered = filtered.replace(/```[\s\S]*?```/g, "");
  filtered = filtered.replace(/`[^`]*`/g, "");
  
  // Remove common HTML patterns
  filtered = filtered.replace(/<!DOCTYPE[\s\S]*?>/gi, "");
  filtered = filtered.replace(/<html[\s\S]*?<\/html>/gi, "");
  
  return filtered.trim();
};

const ChatArea = ({ sessionId }) => {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);
  const dispatch = useDispatch();
  const { messages, isLoading } = useSelector((state) => state.chat);
  const { isStreaming } = useSelector((state) => state.landingPage);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading || isStreaming) return;

    const userMessage = { role: "user", content: input };
    dispatch(addMessage(userMessage));
    setInput("");
    dispatch(setLoading(true));

    try {
      // If it's a generation request (first message or explicit request)
      if (
        messages.length === 0 ||
        input.toLowerCase().includes("generate") ||
        input.toLowerCase().includes("create")
      ) {
        dispatch(setStreaming(true));

        let introMessageAdded = false;

        try {
          await landingPageAPI.generate(
            input,
            sessionId,
            (chunk, fullContent, intro, streamSessionId, isIntroComplete) => {
              // Handle intro message - only add when complete
              if (intro && isIntroComplete && !introMessageAdded) {
                introMessageAdded = true;
                dispatch(addMessage({ role: "assistant", content: intro }));
              }

              // Only append HTML content to the landing page state (not to chat)
              if (chunk) {
                dispatch(appendHtmlContent(chunk));
              }
            }
          );
          
          // Don't update with success message - intro is already shown
        } catch (error) {
          console.error("Generation error:", error);
          const errorMessage = error.message || "Sorry, I encountered an error generating the landing page. Please try again.";
          dispatch(
            addMessage({
              role: "assistant",
              content: errorMessage,
            })
          );
        } finally {
          dispatch(setStreaming(false));
        }
      } else {
        // Regular chat message
        const response = await chatAPI.sendMessage(input, sessionId);
        dispatch(
          addMessage({ role: "assistant", content: response.data.message })
        );
      }
    } catch (error) {
      console.error("Error sending message:", error);
      dispatch(
        addMessage({
          role: "assistant",
          content: "Sorry, I encountered an error. Please try again.",
        })
      );
    } finally {
      dispatch(setLoading(false));
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-600 mt-8">
            <p className="text-lg font-semibold mb-2 text-gray-900">
              Start creating your landing page
            </p>
            <p className="text-sm">
              Describe what you want to build, and I'll generate it for you!
            </p>
          </div>
        )}

        {messages.map((msg, index) => {
          const isLastMessage = index === messages.length - 1;
          const isIntroMessage = msg.role === "assistant" && isLastMessage && isStreaming;
          
          return (
            <div key={index}>
              <div
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    msg.role === "user"
                      ? "bg-gray-800 text-white border border-gray-700"
                      : "bg-gray-100 text-gray-900 border border-gray-200"
                  }`}
                >
                  {msg.content ? (
                    <div className="text-sm markdown-content">
                      <ReactMarkdown>{filterCodeFromMessage(msg.content)}</ReactMarkdown>
                    </div>
                  ) : isStreaming && isLastMessage ? (
                    <span className="inline-flex items-center gap-2 text-gray-600">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating landing page...
                    </span>
                  ) : null}
                </div>
              </div>
              {/* Show loader below intro message when code generation is in progress */}
              {isIntroMessage && msg.content && (
                <div className="flex justify-start mt-2">
                  <div className="bg-gray-100 rounded-lg px-4 py-2 border border-gray-200">
                    <span className="inline-flex items-center gap-2 text-gray-600 text-sm">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating code...
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {isLoading && !isStreaming && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-lg px-4 py-2 border border-gray-200">
              <Loader2 className="w-5 h-5 animate-spin text-gray-600" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="p-4 border-t border-gray-200"
      >
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            disabled={isLoading || isStreaming}
            className="flex-1 px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-gray-400 bg-white text-gray-900 placeholder-gray-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading || isStreaming}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 border border-gray-700"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatArea;
