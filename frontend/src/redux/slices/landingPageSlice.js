import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  currentSessionId: null,
  htmlContent: "",
  title: "",
  isLoading: false,
  isStreaming: false,
};

const landingPageSlice = createSlice({
  name: "landingPage",
  initialState,
  reducers: {
    setSessionId: (state, action) => {
      state.currentSessionId = action.payload;
    },
    setHtmlContent: (state, action) => {
      state.htmlContent = action.payload;
    },
    appendHtmlContent: (state, action) => {
      state.htmlContent += action.payload;
    },
    setTitle: (state, action) => {
      state.title = action.payload;
    },
    setLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setStreaming: (state, action) => {
      state.isStreaming = action.payload;
    },
    reset: (state) => {
      state.htmlContent = "";
      state.title = "";
      state.isLoading = false;
      state.isStreaming = false;
    },
  },
});

export const {
  setSessionId,
  setHtmlContent,
  appendHtmlContent,
  setTitle,
  setLoading,
  setStreaming,
  reset,
} = landingPageSlice.actions;
export default landingPageSlice.reducer;

