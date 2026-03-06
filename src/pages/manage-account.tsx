import { useState, useEffect } from 'react';
import { User, Mail, Lock, Save, Eye, EyeOff, Shield, Camera, Calendar, Clock, BadgeCheck } from 'lucide-react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { motion } from 'framer-motion';
import DashboardLoader from '@/lib/loader';

interface AdminData {
  id: number;
  name: string;
  email: string;
  created_at: string;
  updated_at: string;
  roles: Array<{
    id: number;
    name: string;
    slug: string;
    permissions: string[];
  }>;
}

const ManageAccountPage = () => {
  const [admin, setAdmin] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Profile form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}/admin/account`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setAdmin(response.data);
      setName(response.data.name || '');
      setEmail(response.data.email || '');
      // Simulate minimum loading for smoothness
      setTimeout(() => setLoading(false), 1000);
    } catch (error: any) {
      console.error('Error fetching admin data:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: error.response?.data?.message || 'Failed to load account data',
      });
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(
        `${API_BASE_URL}/admin/account`,
        { name, email },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setAdmin({ ...admin!, ...response.data.admin });

      Swal.fire({
        icon: 'success',
        title: 'Profile Updated',
        text: 'Your account information has been saved successfully.',
        timer: 2000,
        showConfirmButton: false,
        background: '#fff',
        color: '#0f172a',
        iconColor: '#2563eb'
      });
    } catch (error: any) {
      console.error('Error updating profile:', error);
      Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: error.response?.data?.message || 'Failed to update profile',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      Swal.fire({
        icon: 'error',
        title: 'Match Error',
        text: 'New passwords do not match',
      });
      return;
    }

    if (newPassword.length < 8) {
      Swal.fire({
        icon: 'error',
        title: 'Security Requirement',
        text: 'Password must be at least 8 characters long',
      });
      return;
    }

    setSaving(true);

    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API_BASE_URL}/admin/account/password`,
        {
          current_password: currentPassword,
          new_password: newPassword,
          new_password_confirmation: confirmPassword,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      Swal.fire({
        icon: 'success',
        title: 'Password Secured',
        text: 'Your password has been changed successfully.',
        timer: 2000,
        showConfirmButton: false,
        background: '#fff',
        color: '#0f172a',
        iconColor: '#2563eb'
      });
    } catch (error: any) {
      console.error('Error updating password:', error);
      Swal.fire({
        icon: 'error',
        title: 'Action Required',
        text: error.response?.data?.message || 'Failed to update password. Please check your current password.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900">
        <DashboardLoader
          title="Account Settings"
          subtitle="Loading your profile and security configurations..."
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0f172a] transition-colors duration-500 pb-12">
      {/* 1. Hero Header Section */}
      <div className="relative h-48 md:h-60 w-full overflow-hidden">
        <div className="absolute inset-0 bg-blue-950 dark:blue-900">
          <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
          {/* Animated Glows */}
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
            transition={{ duration: 8, repeat: Infinity }}
            className="absolute -top-20 -left-20 w-80 h-80 bg-blue-950 rounded-full blur-[100px]"
          />
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [0.2, 0.4, 0.2] }}
            transition={{ duration: 10, repeat: Infinity, delay: 1 }}
            className="absolute top-1/2 -right-20 w-96 h-96 bg-blue-950 rounded-full blur-[120px]"
          />
        </div>

        {/* Desktop Header Info */}
        <div className="absolute bottom-0 left-0 w-full px-6 md:px-12 pb-14 md:pb-20 flex flex-col md:flex-row items-center md:items-end gap-6 z-10">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative group"
          >
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-3xl bg-white dark:bg-slate-800 p-1.5 shadow-2xl overflow-hidden rotate-3 group-hover:rotate-0 transition-transform duration-500">
              <div className="w-full h-full rounded-2xl bg-blue-950 flex items-center justify-center text-white text-3xl md:text-4xl font-black shadow-inner">
                {admin?.name.charAt(0).toUpperCase()}
              </div>
            </div>
            <button className="absolute -bottom-2 -right-2 p-2 bg-white dark:bg-blue-800 rounded-xl shadow-lg border border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-all scale-0 group-hover:scale-100 duration-300">
              <Camera className="w-4 h-4" />
            </button>
          </motion.div>

          <div className="text-center md:text-left mb-2">
            <motion.h1
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="text-2xl md:text-4xl font-black text-white mb-1 tracking-tight"
            >
              {admin?.name}
            </motion.h1>
            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="text-blue-100/80 text-sm md:text-base font-medium flex items-center justify-center md:justify-start gap-2"
            >
              <Mail className="w-4 h-4" /> {admin?.email}
            </motion.p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 -mt-8 md:-mt-12 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* 2. Side Information Card - Glass */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-4 space-y-6"
          >
            <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-white/20 dark:border-slate-800/50 rounded-3xl shadow-xl overflow-hidden p-6">
              <h3 className="text-lg font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                <BadgeCheck className="w-5 h-5 text-blue-600" />
                Account Overview
              </h3>

              <div className="space-y-6">
                <div>
                  <p className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">Roles & Access</p>
                  <div className="flex flex-wrap gap-2">
                    {admin?.roles.map((role) => (
                      <span key={role.id} className="px-4 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl text-xs font-bold border border-blue-100 dark:border-blue-800/50 flex items-center gap-1.5 transition-all hover:scale-105">
                        <Shield className="w-3 h-3" />
                        {role.name}
                      </span>
                    ))}
                    {(admin?.roles.length === 0) && (
                      <span className="px-4 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-2xl text-xs font-bold italic">
                        No roles assigned
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50/50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700">
                    <Calendar className="w-5 h-5 text-blue-950 mb-2" />
                    <p className="text-[10px] uppercase font-bold text-slate-400">Created</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {new Date(admin?.created_at || '').toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50/50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700">
                    <Clock className="w-5 h-5 text-blue-950 mb-2" />
                    <p className="text-[10px] uppercase font-bold text-slate-400">Last Activity</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {new Date(admin?.updated_at || '').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-blue-950 p-6 rounded-3xl shadow-2xl text-white relative overflow-hidden group">
              <div className="relative z-10">
                <h4 className="font-bold text-lg mb-2">Need help?</h4>
                <p className="text-blue-200 text-sm mb-4 leading-relaxed">Having trouble with your account or permissions? Contact the system administrator.</p>
                <button className="w-full py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-xl text-sm font-bold transition-all border border-white/10">
                  Contact Support
                </button>
              </div>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="absolute -right-10 -bottom-10 opacity-10"
              >
                <Lock size={120} />
              </motion.div>
            </div>
          </motion.div>

          {/* 3. Main Action Column */}
          <div className="lg:col-span-8 space-y-8">

            {/* Profile Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white dark:bg-slate-900/60 backdrop-blur-xl border border-white dark:border-slate-800 rounded-[2.5rem] shadow-2xl p-8 md:p-10"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Profile Credentials</h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Manage your public information and primary contact details</p>
                </div>
                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
                  <User className="w-6 h-6 text-blue-950" />
                </div>
              </div>

              <form onSubmit={handleUpdateProfile} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="group space-y-2">
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-300 ml-1">Display Name</label>
                    <div className="relative group transition-all duration-300">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <User className="h-5 w-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                      </div>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="block w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white font-medium focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none"
                        placeholder="John Doe"
                        required
                      />
                    </div>
                  </div>

                  <div className="group space-y-2">
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-300 ml-1">Email Address</label>
                    <div className="relative group transition-all duration-300">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Mail className="h-5 w-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                      </div>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="block w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white font-medium focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none"
                        placeholder="john@example.com"
                        required
                      />
                    </div>
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={saving}
                  className="w-full md:w-auto px-10 py-4 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl shadow-xl shadow-blue-500/20 flex items-center justify-center gap-3 transition-all disabled:opacity-50"
                >
                  {saving ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Save className="w-5 h-5" />
                  )}
                  {saving ? 'Updating...' : 'Save Profile Changes'}
                </motion.button>
              </form>
            </motion.div>

            {/* Password Activation Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white dark:bg-slate-900/60 backdrop-blur-xl border border-white dark:border-slate-800 rounded-[2.5rem] shadow-2xl p-8 md:p-10"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Security & Privacy</h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Change your password and manage security preferences</p>
                </div>
                <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-2xl">
                  <Lock className="w-6 h-6 text-blue-950" />
                </div>
              </div>

              <form onSubmit={handleUpdatePassword} className="space-y-8">
                <div className="group space-y-2">
                  <label className="text-sm font-bold text-slate-700 dark:text-slate-300 ml-1">Current Password</label>
                  <div className="relative group transition-all duration-300">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Lock className="h-5 w-5 text-slate-400 group-focus-within:text-blue-950 transition-colors" />
                    </div>
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="block w-full pl-12 pr-12 py-4 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white font-medium focus:ring-4 focus:ring-red-500/10 focus:border-red-500 transition-all outline-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                    >
                      {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="group space-y-2">
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-300 ml-1">New Password</label>
                    <div className="relative group transition-all duration-300">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Lock className="h-5 w-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                      </div>
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="block w-full pl-12 pr-12 py-4 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white font-medium focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none"
                        required
                        minLength={8}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                      >
                        {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  <div className="group space-y-2">
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-300 ml-1">Confirm New Password</label>
                    <div className="relative group transition-all duration-300">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Lock className="h-5 w-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                      </div>
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="block w-full pl-12 pr-12 py-4 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white font-medium focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none"
                        required
                        minLength={8}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-2xl">
                  <p className="text-xs font-bold text-blue-700 dark:text-blue-400 flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Security requirement: Minimum 8 characters with numbers or special characters recommended.
                  </p>
                </div>

                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={saving}
                  className="w-full md:w-auto px-10 py-4 bg-gradient-to-r from-slate-800 to-black hover:from-black hover:to-slate-800 text-white font-black rounded-2xl shadow-xl shadow-black/20 flex items-center justify-center gap-3 transition-all disabled:opacity-50"
                >
                  {saving ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Lock className="w-5 h-5" />
                  )}
                  {saving ? 'Processing...' : 'Update Security Password'}
                </motion.button>
              </form>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManageAccountPage;
