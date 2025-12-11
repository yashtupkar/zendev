import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setCredentials, logout } from "./redux/slices/authSlice";
import { authAPI } from "./services/api";
import LoginPage from "./pages/LoginPage";
import SignUpPage from "./pages/SignUpPage";
import LandingPageWorkspace from "./pages/LandingPageWorkspace";
import HomePage from "./pages/LandingPage";

function PrivateRoute({ children }) {
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  return isAuthenticated ? children : <Navigate to="/login" />;
}

function App() {
  const dispatch = useDispatch();
  const { token, isAuthenticated } = useSelector((state) => state.auth);

  // Verify token and restore session on mount
  useEffect(() => {
    const verifyToken = async () => {
      const storedToken = localStorage.getItem("token");
      const storedUser = localStorage.getItem("user");

      if (storedToken && storedUser) {
        try {
          // Verify token is still valid
          const response = await authAPI.getMe();
          if (response.data?.user) {
            dispatch(
              setCredentials({
                user: response.data.user,
                token: storedToken,
              })
            );
          }
        } catch (error) {
          // Token is invalid or expired, clear storage
          console.error("Token verification failed:", error);
          dispatch(logout());
        }
      }
    };

    verifyToken();
  }, []);

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route
        path="/workspace"
        element={
          <PrivateRoute>
            <LandingPageWorkspace />
          </PrivateRoute>
        }
      />
      <Route
        path="/workspace/:sessionId"
        element={
          <PrivateRoute>
            <LandingPageWorkspace />
          </PrivateRoute>
        }
      />
      <Route path="/about" element={<HomePage />} />
      <Route path="/pricing" element={<HomePage />} />
      <Route path="/contact" element={<HomePage />} />
    </Routes>
  );
}

export default App;
