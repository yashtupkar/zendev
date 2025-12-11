import { useState, useRef, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import {
  addMessage,
  updateLastMessage,
  setLoading,
  setMessages,
  setSessionId as setChatSessionId,
} from "../redux/slices/chatSlice";
import {
  appendHtmlContent,
  setStreaming,
  setSessionId,
  setHtmlContent,
} from "../redux/slices/landingPageSlice";
import { setSelectedProject, addProject } from "../redux/slices/projectsSlice";
import { landingPageAPI, chatAPI } from "../services/api";
import { Send, Sparkles, Loader2, FolderOpen } from "lucide-react";
import ReactMarkdown from "react-markdown";
import Navbar from "../components/Navbar";
import ProjectsSidebar from "../components/ProjectsSidebar";

const HomePage = ({
  onProjectCreated,
  initialPrompt,
  autoGenerate,
  onAutoGenerateComplete,
}) => {
  const [input, setInput] = useState(initialPrompt || "");
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { messages, isLoading } = useSelector((state) => state.chat);
  const { isStreaming, currentSessionId } = useSelector(
    (state) => state.landingPage
  );
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [showSidebar, setShowSidebar] = useState(false);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  const handleSend = useCallback(
    async (e) => {
      e.preventDefault();
      if (!input.trim() || isLoading || isStreaming) return;

      const prompt = input.trim();
      setInput("");

      // Generate unique session ID immediately
      const newSessionId = uuidv4();

      // Set session ID in Redux and localStorage
      dispatch(setSessionId(newSessionId));
      dispatch(setChatSessionId(newSessionId));
      dispatch(setSelectedProject(newSessionId));
      localStorage.setItem("currentSessionId", newSessionId);

      // Add user message to chat
      const userMessage = { role: "user", content: prompt };
      dispatch(addMessage(userMessage));

      // Navigate to workspace with sessionId and prompt in state to trigger generation
      navigate(`/workspace/${newSessionId}`, {
        state: { prompt, autoGenerate: true },
      });
    },
    [input, isLoading, isStreaming, dispatch, navigate]
  );

  // Auto-generate when autoGenerate flag is set
  useEffect(() => {
    if (autoGenerate && initialPrompt && !isStreaming && !isLoading) {
      const startGeneration = async () => {
        const prompt = initialPrompt.trim();
        if (!prompt) return;

        // Add user message to chat
        const userMessage = { role: "user", content: prompt };
        dispatch(addMessage(userMessage));
        dispatch(setLoading(true));

        try {
          dispatch(setStreaming(true));

          let receivedSessionId = currentSessionId || uuidv4();
          let introMessageAdded = false;
          let introComplete = false;

          // Generate landing page
          const result = await landingPageAPI.generate(
            prompt,
            receivedSessionId,
            (chunk, fullContent, intro, streamSessionId, isIntroComplete) => {
              // Handle session ID from stream
              if (streamSessionId) {
                receivedSessionId = streamSessionId;
                dispatch(setSessionId(streamSessionId));
                dispatch(setChatSessionId(streamSessionId));
                localStorage.setItem("currentSessionId", streamSessionId);
              }

              // Handle intro message - only add/update when complete
              if (intro && isIntroComplete && !introMessageAdded) {
                introMessageAdded = true;
                introComplete = true;
                dispatch(addMessage({ role: "assistant", content: intro }));
              }

              // Only append HTML content to the landing page state (not to chat)
              if (chunk) {
                dispatch(appendHtmlContent(chunk));
              }
            }
          );

          // Use the session ID from result
          if (result?.sessionId) {
            receivedSessionId = result.sessionId;
            dispatch(setSessionId(result.sessionId));
            dispatch(setChatSessionId(result.sessionId));
            localStorage.setItem("currentSessionId", result.sessionId);
          }

          // Add project to list
          dispatch(
            addProject({
              sessionId: receivedSessionId,
              title:
                prompt.substring(0, 50) + (prompt.length > 50 ? "..." : ""),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            })
          );

          if (onProjectCreated) {
            onProjectCreated(receivedSessionId);
          }

          if (onAutoGenerateComplete) {
            onAutoGenerateComplete();
          }
        } catch (error) {
          console.error("Generation error:", error);
          const errorMessage =
            error.message ||
            "Sorry, I encountered an error generating the landing page. Please try again.";
          dispatch(
            addMessage({
              role: "assistant",
              content: errorMessage,
            })
          );
          if (onAutoGenerateComplete) {
            onAutoGenerateComplete();
          }
        } finally {
          dispatch(setStreaming(false));
          dispatch(setLoading(false));
        }
      };

      startGeneration();
    }
  }, [
    autoGenerate,
    initialPrompt,
    isStreaming,
    isLoading,
    currentSessionId,
    dispatch,
    onProjectCreated,
    onAutoGenerateComplete,
  ]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  const handleCreateNew = () => {
    const newSessionId = uuidv4();
    dispatch(setSessionId(newSessionId));
    dispatch(setChatSessionId(newSessionId));
    dispatch(setSelectedProject(newSessionId));
    dispatch(setHtmlContent(""));
    dispatch(setMessages([]));
    localStorage.setItem("currentSessionId", newSessionId);
    navigate(`/workspace/${newSessionId}`, { replace: true });
  };

  return (
    <div className="flex flex-col bg-white h-screen overflow-hidden">
      {/* Navbar */}
      <Navbar />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden pt-16">
        {/* Sidebar - Only show when user is logged in */}
        {isAuthenticated && (
          <ProjectsSidebar
            isOpen={showSidebar}
            onClose={() => setShowSidebar(false)}
            onCreateNew={handleCreateNew}
          />
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] px-4 py-12 overflow-y-auto relative">
          {/* Sidebar Toggle Button - Only show when user is logged in */}
          {isAuthenticated && (
            <button
              onClick={() => setShowSidebar(!showSidebar)}
              className={`fixed top-20 z-40 p-2 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-lg border border-gray-200 transition-all ${
                showSidebar ? "left-[340px] md:left-[340px]" : "left-4"
              }`}
            >
              <FolderOpen className="w-5 h-5" />
            </button>
          )}

          {/* Logo/Title */}
          <div className="mb-8 text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <h1 className="text-4xl  text-gray-900">
                Turn Your Ideas Into Stunning UI
              </h1>
            </div>
            <p className="text-gray-600 text-lg">
              Describe your UI and watch it come to life
            </p>
          </div>

          {/* Prompt Input */}
          <div className="w-full max-w-3xl">
            <form onSubmit={handleSend} className="relative">
              <div
                className={`relative rounded-2xl border-2 transition-all duration-200 ${
                  isFocused
                    ? "border-gray-400 bg-gray-50"
                    : "border-gray-200 bg-gray-50"
                }`}
              >
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  onKeyDown={handleKeyDown}
                  placeholder="e.g., Create a modern landing page for a SaaS product with a hero section, features, pricing, and testimonials..."
                  disabled={isLoading || isStreaming}
                  rows={4}
                  className="w-full px-6 py-4 bg-transparent text-gray-900 placeholder-gray-500 resize-none focus:outline-none text-lg"
                />
                <div className="absolute bottom-4 right-4 flex items-center gap-2">
                  {isLoading || isStreaming ? (
                    <Loader2 className="w-5 h-5 animate-spin text-gray-600" />
                  ) : (
                    <button
                      type="submit"
                      disabled={!input.trim() || isLoading || isStreaming}
                      className="p-2 bg-gray-800 px-6 py-3  hover:bg-gray-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            </form>

            {/* Helper Text */}
            <div className="mt-4 text-center text-sm text-gray-600">
              Press{" "}
              <kbd className="px-2 py-1 bg-gray-100 border border-gray-200 rounded">
                Enter
              </kbd>{" "}
              to generate,{" "}
              <kbd className="px-2 py-1 bg-gray-100 border border-gray-200 rounded">
                Shift + Enter
              </kbd>{" "}
              for new line
            </div>
          </div>

          {/* Recent Messages Preview */}
          {messages.length > 0 && (
            <div className="mt-12 w-full max-w-3xl">
              <h3 className="text-sm font-semibold text-gray-600 mb-4 uppercase tracking-wide">
                Recent Activity
              </h3>
              <div className="space-y-3">
                {messages.slice(-3).map((msg, index) => (
                  <div
                    key={index}
                    className={`p-4 rounded-lg ${
                      msg.role === "user"
                        ? "bg-gray-100 border border-gray-200"
                        : "bg-gray-50 border border-gray-200"
                    }`}
                  >
                    <div className="text-sm text-gray-700 markdown-content">
                      {msg.content ? (
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      ) : isStreaming && index === messages.length - 1 ? (
                        <span className="inline-flex items-center gap-2">
                          Generating...
                          <Loader2 className="w-4 h-4 animate-spin" />
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HomePage;
