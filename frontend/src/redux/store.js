import { configureStore } from "@reduxjs/toolkit";
import authSlice from "./slices/authSlice";
import landingPageSlice from "./slices/landingPageSlice";
import chatSlice from "./slices/chatSlice";
import projectsSlice from "./slices/projectsSlice";

export const store = configureStore({
  reducer: {
    auth: authSlice,
    landingPage: landingPageSlice,
    chat: chatSlice,
    projects: projectsSlice,
  },
});

