import { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import {
  Maximize2,
  Minimize2,
  Smartphone,
  Tablet,
  Monitor,
} from "lucide-react";

const PreviewPanel = () => {
  const { htmlContent, isStreaming } = useSelector((state) => state.landingPage);
  const [viewportSize, setViewportSize] = useState("Desktop");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const iframeRef = useRef(null);
  const updateTimeoutRef = useRef(null);
  const lastContentRef = useRef("");
  const rafRef = useRef(null);
  const isUpdatingRef = useRef(false);

  const viewportSizes = {
    Mobile: { width: "375px", height: "100%" },
    Tablet: { width: "768px", height: "100%" },
    Desktop: { width: "100%", height: "100%" },
  };

  const currentSize = viewportSizes[viewportSize];

  // Function to attach link interceptors to iframe
  const attachLinkInterceptors = (iframe) => {
    if (!iframe) return;
    
    try {
      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!iframeDoc) return;

      // Intercept all link clicks
      const links = iframeDoc.querySelectorAll('a[href]');
      links.forEach((link) => {
        // Remove existing listeners to avoid duplicates
        const newLink = link.cloneNode(true);
        link.parentNode?.replaceChild(newLink, link);
        
        newLink.addEventListener('click', (e) => {
          const href = newLink.getAttribute('href');
          if (!href) return;

          // Check if it's an external link (starts with http:// or https://)
          if (href.startsWith('http://') || href.startsWith('https://')) {
            // Open external links in a new tab
            e.preventDefault();
            e.stopPropagation();
            window.open(href, '_blank', 'noopener,noreferrer');
          } else if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
            // Allow anchor links, mailto, and tel links to work normally in iframe
            // These won't navigate the parent page
            return;
          } else {
            // For relative/internal links, prevent default to avoid parent navigation
            e.preventDefault();
            e.stopPropagation();
            // Try to navigate within iframe if it's a relative path
            try {
              iframe.contentWindow.location.href = href;
            } catch (error) {
              // If navigation fails, open in new tab as fallback
              window.open(href, '_blank', 'noopener,noreferrer');
            }
          }
        });
      });
    } catch (error) {
      // Cross-origin or other restrictions - links will work normally
      console.debug('Could not intercept iframe links:', error);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Smooth, non-flickering update for preview during streaming
  useEffect(() => {
    // Only update if content actually changed
    if (htmlContent === lastContentRef.current) {
      return;
    }

    // Cancel any pending animation frame
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }

    // Use requestAnimationFrame for smooth updates
    rafRef.current = requestAnimationFrame(() => {
      // Clear any pending timeout updates
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }

      // Batch updates during streaming for smoother experience
      const updateDelay = isStreaming ? 100 : 0;

      updateTimeoutRef.current = setTimeout(() => {
        if (isUpdatingRef.current) {
          return; // Skip if already updating
        }

        isUpdatingRef.current = true;
        const newContent = htmlContent;
        const oldContent = lastContentRef.current;

        // Only update if content changed
        if (newContent !== oldContent) {
          lastContentRef.current = newContent;

          // Use requestAnimationFrame for the actual iframe update to ensure smooth rendering
          requestAnimationFrame(() => {
            // Try to update iframe content directly without full reload
            if (iframeRef.current) {
              try {
                const iframeDoc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
                
                if (iframeDoc) {
                  // If iframe is ready, update directly
                  if (iframeDoc.readyState === 'complete' || iframeDoc.readyState === 'interactive') {
                    // Use document.write for smooth updates without flicker
                    // This replaces content without reloading the iframe
                    iframeDoc.open();
                    iframeDoc.write(newContent);
                    iframeDoc.close();
                    
                    // Re-attach link interceptors after content update
                    requestAnimationFrame(() => {
                      attachLinkInterceptors(iframeRef.current);
                    });
                    
                    isUpdatingRef.current = false;
                    return;
                  }
                }
              } catch (error) {
                // If direct update fails (e.g., cross-origin restrictions)
                console.debug('Direct iframe update failed:', error);
              }
            }
            
            isUpdatingRef.current = false;
          });
        } else {
          isUpdatingRef.current = false;
        }
      }, updateDelay);
    });

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
    };
  }, [htmlContent, isStreaming]);

  // Initialize iframe with content when it first loads and attach link interceptors
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const handleIframeLoad = () => {
      // Attach link interceptors
      attachLinkInterceptors(iframe);
      
      // If there's content available and iframe just loaded, update it
      // The main update effect will handle ongoing updates
      if (htmlContent && htmlContent.trim().length > 0 && lastContentRef.current === "") {
        try {
          const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
          if (iframeDoc && (iframeDoc.readyState === 'complete' || iframeDoc.readyState === 'interactive')) {
            iframeDoc.open();
            iframeDoc.write(htmlContent);
            iframeDoc.close();
            lastContentRef.current = htmlContent;
            setTimeout(() => {
              attachLinkInterceptors(iframe);
            }, 50);
          }
        } catch (error) {
          console.debug('Failed to update iframe on initial load:', error);
        }
      }
    };

    // Listen for iframe load events
    iframe.addEventListener('load', handleIframeLoad);
    
    // Also try immediately if iframe is already loaded
    if (iframe.contentDocument?.readyState === 'complete') {
      handleIframeLoad();
    }

    return () => {
      iframe.removeEventListener('load', handleIframeLoad);
    };
  }, [htmlContent]); // Re-run if htmlContent changes from empty to having content

  const toggleFullscreen = async () => {
    const previewContainer = document.getElementById("preview-container");
    if (!previewContainer) return;

    if (!isFullscreen) {
      await previewContainer.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-100 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewportSize("Mobile")}
            className={`p-2 rounded transition-colors border ${
              viewportSize === "Mobile"
                ? "bg-gray-800 text-white border-gray-700"
                : "text-gray-600 hover:bg-gray-200 border-gray-200"
            }`}
            title="Mobile"
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewportSize("Tablet")}
            className={`p-2 rounded transition-colors border ${
              viewportSize === "Tablet"
                ? "bg-gray-800 text-white border-gray-700"
                : "text-gray-600 hover:bg-gray-200 border-gray-200"
            }`}
            title="Tablet"
          >
            <Tablet className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewportSize("Desktop")}
            className={`p-2 rounded transition-colors border ${
              viewportSize === "Desktop"
                ? "bg-gray-800 text-white border-gray-700"
                : "text-gray-600 hover:bg-gray-200 border-gray-200"
            }`}
            title="Desktop"
          >
            <Monitor className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={toggleFullscreen}
          className="p-2 text-gray-600 hover:bg-gray-200 rounded transition-colors border border-gray-200"
          title="Toggle Fullscreen"
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Preview */}
      <div
        id="preview-container"
        className="flex-1 overflow-auto bg-gray-100 p-4"
        style={{
          display: "flex",
          justifyContent: viewportSize === "Desktop" ? "stretch" : "center",
          alignItems: "center",
        }}
      >
        <div
          className="bg-white shadow-2xl rounded-lg overflow-hidden transition-all duration-300"
          style={{
            width: currentSize.width,
            height: currentSize.height,
            maxHeight: viewportSize === "Desktop" ? "100%" : "667px",
          }}
        >
          <iframe
            ref={iframeRef}
            srcDoc="<!DOCTYPE html><html><head><title>Preview</title></head><body style='display: flex; align-items: center; justify-content: center; height: 100vh; font-family: system-ui; color: #666;'><p>Your landing page will appear here</p></body></html>"
            title="Preview"
            className="w-full h-full border-0"
            sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-modals allow-top-navigation-by-user-activation"
            // Stable key - content updates happen via direct iframe manipulation, not srcDoc changes
            key="preview-iframe"
          />
        </div>
      </div>
    </div>
  );
};

export default PreviewPanel;
