import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Menu, Settings, LogOut,
  User as UserIcon, ChevronDown, ShieldCheck
} from "lucide-react";
import Swal from 'sweetalert2';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from "framer-motion";
import { ThemeToggle } from "@/components/theme-toggle";

// Types
interface User {
  name: string;
  email: string;
  role?: string;
}

interface NavbarProps {
  user?: User | null;
  onToggleSidebar?: () => void;
  showSidebarToggle?: boolean;
  sidebarOpen?: boolean;
  onLogout?: () => void;
}

// Animation Variants


const Navbar = ({ user, onToggleSidebar, showSidebarToggle = false, sidebarOpen, onLogout }: NavbarProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  const location = useLocation();
  const profileRef = useRef<HTMLDivElement>(null);

  const NAV_HEIGHT_EXPANDED = 72;
  const NAV_HEIGHT_CONDENSED = 58;

  const handleLogout = async () => {
    // Detect if dark mode is active on the root element
    const isDarkMode = document.documentElement.classList.contains('dark');

    const result = await Swal.fire({
      title: 'Ready to leave?',
      text: 'You are about to sign out of the admin panel.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#2563eb',
      cancelButtonColor: isDarkMode ? '#374151' : '#9ca3af',
      confirmButtonText: 'Sign Out',
      cancelButtonText: 'Stay',
      background: isDarkMode ? '#111827' : '#ffffff', // gray-900 or white
      color: isDarkMode ? '#f3f4f6' : '#111827',      // gray-100 or gray-900
      customClass: {
        popup: `rounded-3xl border ${isDarkMode ? 'border-gray-800' : 'border-gray-200'}`,
        confirmButton: 'rounded-xl px-6 font-medium',
        cancelButton: 'rounded-xl px-6 font-medium'
      }
    });

    if (result.isConfirmed) {
      if (onLogout) onLogout();
      toast.success('Logged out successfully.', { duration: 3000 });
    }
  };

  const handleScroll = useCallback(() => {
    setScrolled(window.pageYOffset > 20);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
      setIsOpen(false);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
    };
  }, [handleScroll]);

  useEffect(() => {
    setIsOpen(false);
  }, [location]);

  return (
    <>
      <header className="fixed top-0 left-0 w-full z-50 transition-colors duration-300">
        <motion.nav
          initial={false}
          animate={{
            height: scrolled ? NAV_HEIGHT_CONDENSED : NAV_HEIGHT_EXPANDED,
          }}
          className={`
            relative border-b backdrop-blur-xl transition-all duration-500
            ${scrolled
              ? "bg-white/90 dark:bg-gray-900/95 border-gray-200 dark:border-gray-800 shadow-sm"
              : "bg-white/50 dark:bg-gray-900/80 border-transparent"
            }
          `}
        >
          {/* Layout Container */}
          <div className="w-full px-4 md:px-8 h-full flex justify-between items-center">

            {/* Left: Sidebar Toggle + Logo */}
            <div className="flex items-center gap-3">
              {showSidebarToggle && (
                <button
                  onClick={onToggleSidebar}
                  className="flex items-center justify-center w-9 h-9 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50 text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-500/50 hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors"
                  aria-label="Toggle sidebar"
                >
                  <Menu className={`h-5 w-5 transition-transform duration-300 ${sidebarOpen ? '' : 'rotate-180'}`} />
                </button>
              )}

              <Link to="/dashboard" className="flex items-center gap-2.5 group pl-1">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 dark:bg-blue-500 text-white shadow-sm transition-transform group-hover:scale-105">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="flex flex-col justify-center">
                  <span className="text-[17px] font-bold tracking-tight text-gray-900 dark:text-white leading-none group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    Admin Panel
                  </span>
                  <span className={`text-[10px] font-medium tracking-wide text-gray-500 dark:text-gray-400 mt-1 transition-all duration-300 ${scrolled ? 'opacity-0 h-0 overflow-hidden mt-0' : 'opacity-100'}`}>
                    System Management
                  </span>
                </div>
              </Link>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <ThemeToggle />

              {/* User Profile */}
              {user ? (
                <div className="relative z-50" ref={profileRef}>
                  <button
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className={`
                      flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full border transition-all duration-300
                      ${isProfileOpen
                        ? 'bg-blue-50 border-blue-200 dark:bg-gray-800 dark:border-gray-700 ring-2 ring-blue-100 dark:ring-gray-800'
                        : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 hover:border-blue-300 dark:hover:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }
                    `}
                  >
                    <img
                      src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0A1F44&color=fff`}
                      alt={user.name}
                      className="w-7 h-7 rounded-full shadow-sm ring-2 ring-white dark:ring-gray-800"
                    />
                    <div className="hidden md:block text-left">
                      <p className="text-sm font-bold text-gray-800 dark:text-gray-100 leading-none tracking-tight">{user.name}</p>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-gray-500 dark:text-gray-400 transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isProfileOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 overflow-hidden origin-top-right"
                      >
                        <div className="p-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
                          <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1">Account</p>
                          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{user.email}</p>
                        </div>
                        <div className="p-2">
                          {[
                            { icon: UserIcon, label: "Your Profile", path: "/dashboard/manage-account" },
                            { icon: Settings, label: "System Config", path: "/dashboard/system-config" },
                          ].map((item) => (
                            <Link
                              key={item.label}
                              to={item.path}
                              onClick={() => setIsProfileOpen(false)}
                              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                            >
                              <item.icon className="w-4 h-4" />
                              {item.label}
                            </Link>
                          ))}
                        </div>
                        <div className="p-2 border-t border-gray-100 dark:border-gray-800 bg-gray-50/30 dark:bg-transparent">
                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                          >
                            <LogOut className="w-4 h-4" />
                            Sign out
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <Link to="/login" className="px-5 py-2.5 rounded-full bg-blue-600 dark:bg-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-500/30 dark:shadow-blue-500/20 hover:bg-blue-700 dark:hover:bg-blue-600 transition-all">
                  Login
                </Link>
              )}
            </div>
          </div>
        </motion.nav>
      </header>

      {/* Spacer */}
      <div style={{ height: scrolled ? NAV_HEIGHT_CONDENSED : NAV_HEIGHT_EXPANDED }} />

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && isMobile && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-gray-900/60 dark:bg-black/70 backdrop-blur-sm z-40 md:hidden"
            />
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;