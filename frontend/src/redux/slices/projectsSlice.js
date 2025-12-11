import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  projects: [],
  isLoading: false,
  error: null,
  selectedProjectId: null,
};

const projectsSlice = createSlice({
  name: "projects",
  initialState,
  reducers: {
    setProjects: (state, action) => {
      state.projects = action.payload;
      state.isLoading = false;
      state.error = null;
    },
    addProject: (state, action) => {
      state.projects.unshift(action.payload);
    },
    updateProject: (state, action) => {
      const index = state.projects.findIndex(
        (p) => p.sessionId === action.payload.sessionId
      );
      if (index !== -1) {
        state.projects[index] = { ...state.projects[index], ...action.payload };
      }
    },
    removeProject: (state, action) => {
      state.projects = state.projects.filter(
        (p) => p.sessionId !== action.payload
      );
    },
    setSelectedProject: (state, action) => {
      state.selectedProjectId = action.payload;
    },
    setLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.isLoading = false;
    },
  },
});

export const {
  setProjects,
  addProject,
  updateProject,
  removeProject,
  setSelectedProject,
  setLoading,
  setError,
} = projectsSlice.actions;
export default projectsSlice.reducer;

