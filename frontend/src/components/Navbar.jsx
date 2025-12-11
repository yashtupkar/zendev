import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logout } from "../redux/slices/authSlice";
import { User, LogOut, Coins } from "lucide-react";
import { useState, useEffect } from "react";
import { authAPI } from "../services/api";

const Navbar = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const [tokens, setTokens] = useState(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      loadTokens();
    }
  }, [isAuthenticated]);

  const loadTokens = async () => {
    try {
      const response = await authAPI.getMe();
      if (response.data?.subscription) {
        setTokens(response.data.subscription.remainingTokens);
      }
    } catch (error) {
      console.error("Error loading tokens:", error);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate("/");
    setShowProfileMenu(false);
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-400 to-indigo-500 flex items-center justify-center">
              <span className="text-white font-bold text-lg">Z</span>
            </div>
            <span className="text-gray-900 font-semibold text-xl">ZenDev</span>
          </Link>

          {/* Navigation Links */}
          {/* <div className="hidden md:flex items-center gap-6">
            <Link
              to="/about"
              className="text-zinc-400 hover:text-white transition-colors"
            >
              About
            </Link>
            <Link
              to="/pricing"
              className="text-zinc-400 hover:text-white transition-colors"
            >
              Pricing
            </Link>
            <Link
              to="/contact"
              className="text-zinc-400 hover:text-white transition-colors"
            >
              Contact
            </Link>
          </div> */}

          {/* Auth Section */}
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                {/* Tokens Display */}
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-gray-100 rounded-lg border border-gray-200">
                  <Coins className="w-4 h-4 text-yellow-500" />
                  <span className="text-gray-900 text-sm font-medium">
                    {tokens !== null ? tokens : "..."}
                  </span>
                </div>

                {/* Profile Menu */}
                <div className="relative">
                  <button
                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg border border-gray-200 transition-colors"
                  >
                    <User className="w-4 h-4 text-gray-600" />
                    <span className="text-gray-900 text-sm hidden sm:inline">
                      {user?.name || user?.username || user?.email?.split("@")[0]}
                    </span>
                  </button>

                  {showProfileMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowProfileMenu(false)}
                      />
                      <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-xl z-50">
                        <Link
                          to="/workspace"
                          onClick={() => setShowProfileMenu(false)}
                          className="block px-4 py-2 text-sm text-gray-900 hover:bg-gray-100 transition-colors"
                        >
                          Workspace
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100 transition-colors flex items-center gap-2"
                        >
                          <LogOut className="w-4 h-4" />
                          Logout
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
                >
                  Join Waitlist
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

