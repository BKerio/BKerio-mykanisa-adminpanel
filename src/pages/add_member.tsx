import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
    User,
    Mail,
    Phone,
    Calendar,
    Church,
    Users,
    Shield,
    Upload,
    ChevronRight,
    ChevronLeft,
    CheckCircle2,
    Loader2,
    AlertCircle,
    UserPlus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import DashboardLoader from '@/lib/loader';

interface Group {
    id: number;
    name: string;
}

interface EnrichedParish {
    id: number;
    name: string;
    presbytery_id: number;
    presbytery_name: string;
    region_id: number;
    region_name: string;
}

const AddMemberPage = () => {
    const navigate = useNavigate();
    const dropdownRef = useRef<HTMLDivElement>(null);
    const [currentStep, setCurrentStep] = useState(0);
    const [loading, setLoading] = useState(false);
    const [dataLoading, setDataLoading] = useState(true);

    // Form State
    const [formData, setFormData] = useState({
        full_name: '',
        date_of_birth: '',
        national_id: '',
        email: '',
        gender: 'Male',
        marital_status: 'Single',
        telephone: '',
        region: '',
        presbytery: '',
        parish: '',
        district: '',
        congregation: '',
        is_baptized: false,
        takes_holy_communion: false,
        group_ids: [] as number[],
        password: '',
        password_confirmation: '',
    });

    const [profileImage, setProfileImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);

    // Metadata
    const [parishes, setParishes] = useState<EnrichedParish[]>([]);
    const [groups, setGroups] = useState<Group[]>([]);
    const [filteredParishes, setFilteredParishes] = useState<EnrichedParish[]>([]);
    const [parishSearch, setParishSearch] = useState('');
    const [showParishDropdown, setShowParishDropdown] = useState(false);

    // Selection state IDs (legacy/internal)

    const API_URL = import.meta.env.VITE_API_URL;

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            const [parishesRes, groupsRes] = await Promise.all([
                axios.get(`${API_URL}/parishes-all`),
                axios.get(`${API_URL}/groups`)
            ]);
            const allParishes = parishesRes.data.parishes || [];
            setParishes(allParishes);
            setFilteredParishes(allParishes);
            setGroups(groupsRes.data.groups || []);
        } catch (err) {
            toast.error('Failed to load essential data');
        } finally {
            setDataLoading(false);
        }
    };

    useEffect(() => {
        if (parishSearch.trim() === '') {
            setFilteredParishes(parishes);
        } else {
            const lowSearch = parishSearch.toLowerCase();
            setFilteredParishes(
                parishes.filter(p => p.name.toLowerCase().includes(lowSearch))
            );
        }
    }, [parishSearch, parishes]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowParishDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleParishSelect = (p: EnrichedParish) => {
        setFormData(prev => ({
            ...prev,
            parish: p.name,
            presbytery: p.presbytery_name,
            region: p.region_name
        }));
        setParishSearch(p.name);
        setShowParishDropdown(false);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target as HTMLInputElement;
        const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
        setFormData(prev => ({ ...prev, [name]: val }));
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setProfileImage(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const toggleGroup = (groupId: number) => {
        setFormData(prev => {
            const current = prev.group_ids;
            if (current.includes(groupId)) {
                return { ...prev, group_ids: current.filter(id => id !== groupId) };
            } else {
                return { ...prev, group_ids: [...current, groupId] };
            }
        });
    };

    const validateStep = () => {
        switch (currentStep) {
            case 0:
                if (!formData.full_name || !formData.email || !formData.date_of_birth || !formData.telephone) {
                    toast.error('Please fill in all required personal fields');
                    return false;
                }
                // Age check for National ID
                const birthDate = new Date(formData.date_of_birth);
                const age = new Date().getFullYear() - birthDate.getFullYear();
                if (age >= 18 && !formData.national_id) {
                    toast.error('National ID is required for members 18+');
                    return false;
                }
                return true;
            case 1:
                if (!formData.parish || !formData.presbytery || !formData.region || !formData.congregation || !formData.district) {
                    toast.error('Please complete church structure details');
                    return false;
                }
                return true;
            case 2:
                return true; // Membership status (toggles)
            case 3:
                if (!formData.password || formData.password.length < 6) {
                    toast.error('Password must be at least 6 characters');
                    return false;
                }
                if (formData.password !== formData.password_confirmation) {
                    toast.error('Passwords do not match');
                    return false;
                }
                return true;
            default:
                return false;
        }
    };

    const handleSubmit = async () => {
        if (!validateStep()) return;

        setLoading(true);
        try {
            const submissionData = new FormData();

            // Append all fields
            Object.entries(formData).forEach(([key, value]) => {
                if (key === 'group_ids') {
                    submissionData.append(key, JSON.stringify(value));
                } else if (key === 'is_baptized' || key === 'takes_holy_communion') {
                    submissionData.append(key, value ? 'true' : 'false');
                } else {
                    submissionData.append(key, value as string);
                }
            });

            if (profileImage) {
                submissionData.append('profile_image', profileImage);
            }

            const res = await axios.post(`${API_URL}/members/register`, submissionData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (res.data.status === 200) {
                toast.success('Member registered successfully');
                navigate('/dashboard/members');
            } else {
                toast.error(res.data.message || 'Registration failed');
            }
        } catch (err: any) {
            const msg = err.response?.data?.message || 'Something went wrong during registration';
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    const steps = [
        { title: 'Personal', icon: User },
        { title: 'Church', icon: Church },
        { title: 'Status', icon: CheckCircle2 },
        { title: 'Security', icon: Shield },
    ];

    if (dataLoading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 transition-colors">
                <DashboardLoader
                    title="Preparing Registration"
                    subtitle="Fetching regions, groups, and essential onboarding data..."
                />
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8">
            {/* Header */}
            <div className="mb-8 flex items-center gap-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl">
                    <UserPlus className="w-8 h-8" />
                </div>
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Register New Member</h1>
                    <p className="text-slate-500 dark:text-slate-400">Onboarding members who haven't installed the app</p>
                </div>
            </div>

            {/* Progress Stepper */}
            <div className="mb-12 relative flex justify-between">
                <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-100 dark:bg-slate-800 -translate-y-1/2 -z-10 rounded-full" />
                <div
                    className="absolute top-1/2 left-0 h-1 bg-blue-500 -translate-y-1/2 -z-10 rounded-full transition-all duration-500"
                    style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
                />
                {steps.map((step, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-2">
                        <div
                            className={`
                w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300
                ${idx <= currentStep
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                                    : 'bg-white dark:bg-slate-900 text-slate-400 border border-slate-200 dark:border-slate-800'
                                }
              `}
                        >
                            <step.icon className="w-5 h-5" />
                        </div>
                        <span className={`text-xs font-bold uppercase tracking-wider ${idx <= currentStep ? 'text-blue-600' : 'text-slate-400'}`}>
                            {step.title}
                        </span>
                    </div>
                ))}
            </div>

            {/* Form Content */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden min-h-[500px] flex flex-col">
                <div className="p-6 md:p-10 flex-1">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentStep}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.3 }}
                        >
                            {currentStep === 0 && (
                                <div className="space-y-6">
                                    <div className="flex flex-col md:flex-row gap-8 items-start">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="relative group">
                                                <div className="w-32 h-32 rounded-3xl bg-slate-50 dark:bg-slate-800 border-2 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden transition-all group-hover:border-blue-400">
                                                    {imagePreview ? (
                                                        <img src={imagePreview} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <Upload className="w-8 h-8 text-slate-400" />
                                                    )}
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={handleImageChange}
                                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                                    />
                                                </div>
                                                <div className="absolute -bottom-2 -right-2 p-2 bg-blue-600 text-white rounded-xl shadow-lg">
                                                    <Upload className="w-4 h-4" />
                                                </div>
                                            </div>
                                            <span className="text-xs font-medium text-slate-500">Profile Photo</span>
                                        </div>

                                        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                                            <div className="col-span-1 md:col-span-2 space-y-2">
                                                <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                                    <User className="w-4 h-4" /> Full Name *
                                                </label>
                                                <input
                                                    name="full_name"
                                                    value={formData.full_name}
                                                    onChange={handleInputChange}
                                                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none"
                                                    placeholder="John Doe"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                                    <Mail className="w-4 h-4" /> Email *
                                                </label>
                                                <input
                                                    name="email"
                                                    type="email"
                                                    value={formData.email}
                                                    onChange={handleInputChange}
                                                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none"
                                                    placeholder="john@example.com"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                                    <Phone className="w-4 h-4" /> Telephone *
                                                </label>
                                                <input
                                                    name="telephone"
                                                    value={formData.telephone}
                                                    onChange={handleInputChange}
                                                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none"
                                                    placeholder="0712345678"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                                    <Calendar className="w-4 h-4" /> Date of Birth *
                                                </label>
                                                <input
                                                    name="date_of_birth"
                                                    type="date"
                                                    value={formData.date_of_birth}
                                                    onChange={handleInputChange}
                                                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                                    National ID
                                                </label>
                                                <input
                                                    name="national_id"
                                                    value={formData.national_id}
                                                    onChange={handleInputChange}
                                                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none"
                                                    placeholder="ID Number(if 18 years or older)"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Gender</label>
                                                <select
                                                    name="gender"
                                                    value={formData.gender}
                                                    onChange={handleInputChange}
                                                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                                                >
                                                    <option value="Male">Male</option>
                                                    <option value="Female">Female</option>
                                                </select>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Marital Status</label>
                                                <select
                                                    name="marital_status"
                                                    value={formData.marital_status}
                                                    onChange={handleInputChange}
                                                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                                                >
                                                    <option value="Single">Single</option>
                                                    <option value="Married (Customary)">Married (Customary)</option>
                                                    <option value="Married (Church Wedding)">Married (Church Wedding)</option>
                                                    <option value="Divorced">Divorced</option>
                                                    <option value="Widow">Widow</option>
                                                    <option value="Widower">Widower</option>
                                                    <option value="Separated">Separated</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {currentStep === 1 && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="col-span-1 md:col-span-2 space-y-2 relative" ref={dropdownRef}>
                                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                            <Church className="w-4 h-4" /> Search & Select Parish *
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                placeholder="Type to search parish..."
                                                value={parishSearch}
                                                onChange={(e) => {
                                                    setParishSearch(e.target.value);
                                                    setShowParishDropdown(true);
                                                    // Clear parents if user starts typing a new one without selecting
                                                    if (formData.parish !== e.target.value) {
                                                        setFormData(prev => ({ ...prev, parish: '', presbytery: '', region: '' }));
                                                    }
                                                }}
                                                onFocus={() => setShowParishDropdown(true)}
                                                className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                                            />
                                            {showParishDropdown && filteredParishes.length > 0 && (
                                                <div className="absolute z-50 w-full mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-h-60 overflow-y-auto">
                                                    {filteredParishes.map(p => (
                                                        <div
                                                            key={p.id}
                                                            onClick={() => handleParishSelect(p)}
                                                            className="p-3 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-100 dark:border-slate-800 last:border-0"
                                                        >
                                                            <p className="font-bold text-sm text-slate-900 dark:text-white">{p.name}</p>
                                                            <p className="text-xs text-slate-500">{p.presbytery_name} • {p.region_name}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                            District *
                                        </label>
                                        <input
                                            name="district"
                                            value={formData.district}
                                            onChange={handleInputChange}
                                            className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                                            placeholder="e.g. Northeast"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                            Congregation *
                                        </label>
                                        <input
                                            name="congregation"
                                            value={formData.congregation}
                                            onChange={handleInputChange}
                                            className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                                            placeholder="e.g. Main Sanctuary"
                                        />
                                    </div>

                                    <div className="col-span-1 md:col-span-2 space-y-4">
                                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                            <Users className="w-4 h-4" /> Church Groups
                                        </label>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                            {groups.map(group => (
                                                <div
                                                    key={group.id}
                                                    onClick={() => toggleGroup(group.id)}
                                                    className={`
                            p-3 rounded-xl border cursor-pointer transition-all text-center text-xs font-bold
                            ${formData.group_ids.includes(group.id)
                                                            ? 'bg-blue-600 border-blue-600 text-white'
                                                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                                                        }
                          `}
                                                >
                                                    {group.name}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {currentStep === 2 && (
                                <div className="max-w-md mx-auto space-y-8 py-8">
                                    <div className="flex items-center justify-between p-6 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
                                        <div className="flex items-center gap-4">
                                            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-full">
                                                <CheckCircle2 className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold">Baptized?</h4>
                                                <p className="text-xs text-slate-500">Member has undergone baptism</p>
                                            </div>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                name="is_baptized"
                                                checked={formData.is_baptized}
                                                onChange={handleInputChange}
                                                className="sr-only peer"
                                            />
                                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                                        </label>
                                    </div>

                                    <div className="flex items-center justify-between p-6 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
                                        <div className="flex items-center gap-4">
                                            <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 rounded-full">
                                                <Shield className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold">Holy Communion?</h4>
                                                <p className="text-xs text-slate-500">Member takes holy communion</p>
                                            </div>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                name="takes_holy_communion"
                                                checked={formData.takes_holy_communion}
                                                onChange={handleInputChange}
                                                className="sr-only peer"
                                            />
                                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
                                        </label>
                                    </div>

                                    <div className="bg-amber-50 dark:bg-amber-950/20 p-4 rounded-xl border border-amber-200 dark:border-amber-900/30 flex gap-3 text-amber-800 dark:text-amber-400">
                                        <AlertCircle className="w-5 h-5 shrink-0" />
                                        <p className="text-xs font-medium">These statuses determine eligible church activities and reports for the member.</p>
                                    </div>
                                </div>
                            )}

                            {currentStep === 3 && (
                                <div className="max-w-md mx-auto space-y-6 py-8">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                            <Shield className="w-4 h-4" /> Password *
                                        </label>
                                        <input
                                            name="password"
                                            type="password"
                                            value={formData.password}
                                            onChange={handleInputChange}
                                            className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                                            placeholder="••••••"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                            <Shield className="w-4 h-4" /> Confirm Password *
                                        </label>
                                        <input
                                            name="password_confirmation"
                                            type="password"
                                            value={formData.password_confirmation}
                                            onChange={handleInputChange}
                                            className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                                            placeholder="••••••"
                                        />
                                    </div>

                                    <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200 dark:border-blue-900/30 text-blue-800 dark:text-blue-400">
                                        <p className="text-xs font-medium">This password will allow the member to sign into the mobile app once it's installed.</p>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* Footer Actions */}
                <div className="p-6 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex justify-between">
                    <button
                        onClick={() => currentStep > 0 && setCurrentStep(curr => curr - 1)}
                        disabled={currentStep === 0 || loading}
                        className={`
              flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all
              ${currentStep === 0
                                ? 'text-slate-300 cursor-not-allowed'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800'
                            }
            `}
                    >
                        <ChevronLeft className="w-5 h-5" /> Back
                    </button>

                    {currentStep < steps.length - 1 ? (
                        <button
                            onClick={() => validateStep() && setCurrentStep(curr => curr + 1)}
                            className="flex items-center gap-2 px-8 py-3 bg-slate-900 dark:bg-blue-600 text-white rounded-xl font-bold hover:bg-slate-800 dark:hover:bg-blue-700 shadow-lg transition-all"
                        >
                            Continue <ChevronRight className="w-5 h-5" />
                        </button>
                    ) : (
                        <button
                            onClick={handleSubmit}
                            disabled={loading}
                            className="flex items-center gap-2 px-10 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" /> Finalizing...
                                </>
                            ) : (
                                <>
                                    Register Member <CheckCircle2 className="w-5 h-5" />
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AddMemberPage;
