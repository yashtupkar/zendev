import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  messages: [],
  currentSessionId: null,
  isLoading: false,
};

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    setSessionId: (state, action) => {
      state.currentSessionId = action.payload;
    },
    setMessages: (state, action) => {
      state.messages = action.payload;
    },
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    updateLastMessage: (state, action) => {
      if (state.messages.length > 0) {
        const lastMessage = state.messages[state.messages.length - 1];
        if (lastMessage.role === "assistant") {
          lastMessage.content += action.payload;
        }
      }
    },
    setLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    reset: (state) => {
      state.messages = [];
      state.isLoading = false;
    },
  },
});

export const {
  setSessionId,
  setMessages,
  addMessage,
  updateLastMessage,
  setLoading,
  reset,
} = chatSlice.actions;
export default chatSlice.reducer;

