import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import {
  setProjects,
  setSelectedProject,
  setLoading,
  setError,
  removeProject,
} from "../redux/slices/projectsSlice";
import { setSessionId } from "../redux/slices/landingPageSlice";
import { setSessionId as setChatSessionId } from "../redux/slices/chatSlice";
import { landingPageAPI } from "../services/api";
import { Plus, Trash2, FileText, Loader2 } from "lucide-react";

const ProjectsSidebar = ({ isOpen, onClose, onCreateNew }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { projects, isLoading, selectedProjectId } = useSelector(
    (state) => state.projects
  );
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (user && isOpen) {
      loadProjects();
    }
  }, [user, isOpen]);

  const loadProjects = async () => {
    const userId = user?._id || user?.id;
    if (!userId) return;
    dispatch(setLoading(true));
    try {
      const response = await landingPageAPI.getAll(userId);
      dispatch(setProjects(response.data || []));
    } catch (error) {
      console.error("Error loading projects:", error);
      dispatch(setError("Failed to load projects"));
    }
  };

  const handleProjectSelect = (sessionId) => {
    dispatch(setSelectedProject(sessionId));
    dispatch(setSessionId(sessionId));
    dispatch(setChatSessionId(sessionId));
    localStorage.setItem("currentSessionId", sessionId);
    onClose();
  };

  const handleDeleteProject = async (e, sessionId) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this project?")) return;

    try {
      await landingPageAPI.delete(sessionId);
      dispatch(removeProject(sessionId));
      if (selectedProjectId === sessionId) {
        const newSessionId = uuidv4();
        dispatch(setSelectedProject(newSessionId));
        dispatch(setSessionId(newSessionId));
        dispatch(setChatSessionId(newSessionId));
        localStorage.setItem("currentSessionId", newSessionId);
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      alert("Failed to delete project");
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-40 md:hidden"
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-80 bg-gray-50 border-r border-gray-200 z-50 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Projects</h2>
            <button
              onClick={onClose}
              className="text-gray-600 hover:text-gray-900 md:hidden"
            >
              ×
            </button>
          </div>
          <button
            onClick={onCreateNew}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-lg border border-gray-200 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Project</span>
          </button>
        </div>

        {/* Projects List */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-gray-600" />
            </div>
          ) : projects.length === 0 ? (
            <div className="p-4 text-center text-gray-600 text-sm">
              No projects yet. Create your first project!
            </div>
          ) : (
            <div className="p-2">
              {projects.map((project) => (
                <div
                  key={project.sessionId}
                  onClick={() => handleProjectSelect(project.sessionId)}
                  className={`group relative p-3 mb-2 rounded-lg cursor-pointer transition-colors ${
                    selectedProjectId === project.sessionId
                      ? "bg-gray-200 border border-gray-300"
                      : "bg-white hover:bg-gray-100 border border-transparent"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <FileText className="w-4 h-4 text-gray-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-medium text-gray-900 truncate">
                        {project.title || "Untitled Project"}
                      </h3>
                      <p className="text-xs text-gray-500 mt-1">
                        {formatDate(project.updatedAt || project.createdAt)}
                      </p>
                    </div>
                    <button
                      onClick={(e) => handleDeleteProject(e, project.sessionId)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-gray-500 hover:text-red-600 transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ProjectsSidebar;

