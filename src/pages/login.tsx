import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Mail, Lock, Loader2, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';

import Admin_Avator from "@/assets/icon.png";

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // Handle Enter key for submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      toast.error('Please enter both email and password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/admin/login`, {
        email,
        password
      });

      if (!res.data.token) {
        toast.error('Authentication failed: Invalid response from server');
        return;
      }

      localStorage.setItem('token', res.data.token);
      navigate('/dashboard');
    } catch (err) {
      let errorMessage = 'Authentication failed. Please check your credentials.';

      if (axios.isAxiosError(err)) {
        errorMessage = err.response?.data?.message || err.message || errorMessage;
      }
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 transition-colors duration-300 relative overflow-hidden">

      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-blue-500/10 blur-[120px] dark:bg-blue-600/5" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] rounded-full bg-indigo-500/10 blur-[120px] dark:bg-indigo-600/5" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-[380px]"
      >
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] rounded-3xl p-6 md:p-8 border border-white dark:border-slate-800 relative">

          {/* Header Section */}
          <div className="flex flex-col items-center mb-6 pt-2">
            <div className="relative z-10">
              <div className="w-16 h-16 bg-white rounded-full shadow-lg flex items-center justify-center p-1.5 border border-slate-50 relative group transition-transform hover:scale-105 duration-500">
                <img
                  src={Admin_Avator}
                  alt="Admin Avatar"
                  draggable={false}
                  className="w-10 h-auto object-contain"
                />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 bg-[#0A1F44] text-white p-1.5 rounded-[10px] shadow-sm border-2 border-white dark:border-slate-900">
                <ShieldCheck className="w-3 h-3" />
              </div>
            </div>

            <h2 className="text-lg font-bold text-[#0A1F44] dark:text-white mt-4 tracking-tight text-center">
              Admin Gateway
            </h2>
            <p className="text-slate-400 font-medium text-[11px] mt-1 text-center">
              Please enter your credentials to access the console.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div className="relative p-1.5 h-11 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl shadow-sm flex items-center gap-3 group focus-within:border-[#0A1F44]/20 transition-all">
              <div className="w-8 h-8 bg-slate-50 dark:bg-slate-900 rounded-lg flex items-center justify-center group-focus-within:bg-[#0A1F44]/5 transition-colors">
                <Mail className="w-4 h-4 text-slate-300 group-focus-within:text-[#0A1F44]" />
              </div>
              <div className="flex-1">
                <input
                  type="email"
                  placeholder="admin@pcea.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent outline-none font-medium text-[#0A1F44] dark:text-white text-[13px] placeholder:text-slate-300 py-2"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="relative p-1.5 h-11 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl shadow-sm flex items-center gap-3 group focus-within:border-[#0A1F44]/20 transition-all">
              <div className="w-8 h-8 bg-slate-50 dark:bg-slate-900 rounded-lg flex items-center justify-center group-focus-within:bg-[#0A1F44]/5 transition-colors">
                <Lock className="w-4 h-4 text-slate-300 group-focus-within:text-[#0A1F44]" />
              </div>
              <div className="flex-1">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent outline-none font-medium text-[#0A1F44] dark:text-white text-[13px] placeholder:text-slate-300 py-2"
                  required
                  disabled={isLoading}
                />
              </div>
              <button
                type="button"
                className="pr-3 text-slate-300 hover:text-[#0A1F44] transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 group relative flex items-center justify-center px-6 bg-[#0A1F44] hover:bg-[#0A1F44]/90 text-white rounded-xl font-bold transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed shadow-xl shadow-[#0A1F44]/20 mt-3 overflow-hidden"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <span className="flex items-center gap-2 text-xs uppercase tracking-widest">
                  Authorize & Login
                </span>
              )}
              {/* Subtle shine effect */}
              <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent group-hover:left-[100%] transition-all duration-1000" />
            </button>
          </form>

          {/* Footer Decoration */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
            <p className="text-center text-[10px] text-slate-400 dark:text-slate-500 font-medium">
              © {new Date().getFullYear()} My Kanisa Admin Panel • Version 2.4.0
            </p>
          </div>
        </div>
      </motion.div>
    </div >
  );
}

export default Login;