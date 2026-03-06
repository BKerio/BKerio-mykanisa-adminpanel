import { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import dayjs from 'dayjs';
import {
    Search,
    Filter,
    Calendar,
    CheckCircle2,
    XCircle,
    Clock,
    Heart,
    Hand,
    TrendingUp,
    PieChart,
    Target,
    ChevronLeft,
    ChevronRight,
    AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import DashboardLoader from '@/lib/loader';

// --- Types ---
interface Member {
    id: number;
    full_name: string;
    e_kanisa_number: string;
    congregation: string;
    telephone: string;
}

interface Pledge {
    id: number;
    account_type: string;
    pledge_amount: number;
    fulfilled_amount: number;
    remaining_amount: number;
    status: string;
    period: string; // Weekly, Monthly, Quarterly, Yearly
    pledge_date: string;
    target_date?: string;
    description?: string;
    member: Member | null;
}

interface PledgeSummary {
    total_pledged: number;
    total_fulfilled: number;
    total_remaining: number;
    count: number;
}

interface PaginatedResponse {
    data: Pledge[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    summary: PledgeSummary;
    period_breakdown: Record<string, number>;
}

// --- Helpers ---
const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
        style: 'currency',
        currency: 'KES',
        minimumFractionDigits: 0,
    }).format(amount);
};

const getStatusBadge = (status: string) => {
    switch (status) {
        case 'fulfilled':
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800/50">
                    <CheckCircle2 className="w-3 h-3" /> Fulfilled
                </span>
            );
        case 'active':
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800/50">
                    <Target className="w-3 h-3" /> Active
                </span>
            );
        case 'cancelled':
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/50">
                    <XCircle className="w-3 h-3" /> Cancelled
                </span>
            );
        default:
            return <span className="text-slate-500 dark:text-slate-400 capitalize">{status}</span>;
    }
};

const getPeriodBadge = (period: string) => {
    const colors: Record<string, string> = {
        'Weekly': 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-300 dark:border-violet-800/50',
        'Monthly': 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-900/20 dark:text-pink-300 dark:border-pink-800/50',
        'Quarterly': 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/20 dark:text-cyan-300 dark:border-cyan-800/50',
        'Yearly': 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800/50',
    };

    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${colors[period] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
            {period || 'One-Time'}
        </span>
    );
};

// --- Sub-Component: Circular Percentage ---
const CircularPercentage = ({ percentage, colorClass, size = 40 }: { percentage: number; colorClass: string; size?: number }) => {
    const radius = 16;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (Math.min(percentage, 100) / 100) * circumference;

    return (
        <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
            <svg className="transform -rotate-90 w-full h-full">
                <circle
                    cx="50%"
                    cy="50%"
                    r={radius}
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="transparent"
                    className="text-slate-200 dark:text-slate-800"
                />
                <circle
                    cx="50%"
                    cy="50%"
                    r={radius}
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className={`transition-all duration-1000 ease-out ${colorClass}`}
                />
            </svg>
            <span className={`absolute text-[10px] font-bold ${colorClass}`}>
                {Math.round(percentage)}%
            </span>
        </div>
    );
};

// --- Sub-Component: Pledge Row ---
const PledgeRow = ({ pledge, index }: { pledge: Pledge; index: number }) => {
    const memberName = pledge.member?.full_name || 'Anonymous';
    const initials = memberName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    const fulfillmentPercent = pledge.pledge_amount > 0 ? (pledge.fulfilled_amount / pledge.pledge_amount) * 100 : 0;

    // Determine color based on progress and status
    let progressColor = "text-blue-500";
    if (fulfillmentPercent >= 100) progressColor = "text-green-500";
    if (pledge.status === 'cancelled') progressColor = "text-slate-400";

    return (
        <motion.tr
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="group border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
        >
            {/* 1. Date */}
            <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex flex-col text-slate-600 dark:text-slate-400">
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{dayjs(pledge.pledge_date).format('DD MMM YYYY')}</span>
                    {pledge.target_date && (
                        <span className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" /> Due {dayjs(pledge.target_date).format('DD MMM')}
                        </span>
                    )}
                </div>
            </td>

            {/* 2. Member */}
            <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-500 dark:text-slate-400">
                        {initials}
                    </div>
                    <div>
                        <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">{memberName}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-500 font-mono">
                            {pledge.member?.e_kanisa_number || 'N/A'}
                        </div>
                    </div>
                </div>
            </td>

            {/* 3. Pledge Info */}
            <td className="px-6 py-4">
                <div className="flex flex-col gap-1">
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-200">{pledge.account_type}</span>
                    {getPeriodBadge(pledge.period)}
                </div>
            </td>

            {/* 4. Amounts & Progress */}
            <td className="px-6 py-4">
                <div className="flex items-center gap-4">
                    <CircularPercentage percentage={fulfillmentPercent} colorClass={progressColor} size={42} />
                    <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-medium text-slate-500">Goal: <span className="text-slate-900 dark:text-slate-200 font-bold">{formatCurrency(pledge.pledge_amount)}</span></span>
                        <div className="flex flex-col text-[10px] text-slate-400">
                            <span>Pd: {formatCurrency(pledge.fulfilled_amount)}</span>
                            <span>Bal: {formatCurrency(pledge.remaining_amount)}</span>
                        </div>
                    </div>
                </div>
            </td>

            {/* 5. Status */}
            <td className="px-6 py-4">
                {getStatusBadge(pledge.status)}
            </td>
        </motion.tr>
    );
};

// --- Summary Card ---
const SummaryCard = ({ title, value, subtext, icon: Icon, colorClass }: any) => (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
        <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-500 mb-1">{title}</p>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{value}</h3>
            {subtext && <p className="text-xs text-slate-400 mt-1">{subtext}</p>}
        </div>
        <div className={`p-3 rounded-xl ${colorClass}`}>
            <Icon className="w-5 h-5" />
        </div>
    </div>
);

// --- Main Page ---
const PledgesPage = () => {
    const API_URL = import.meta.env.VITE_API_URL;
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [statusFilter, setStatusFilter] = useState("");
    const [periodFilter, setPeriodFilter] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [data, setData] = useState<Pledge[]>([]);
    const [summary, setSummary] = useState<PledgeSummary | null>(null);
    const [total, setTotal] = useState(0);
    const [isFirstLoad, setIsFirstLoad] = useState(true);

    const token = useMemo(
        () => (typeof window !== "undefined" ? localStorage.getItem("token") : null),
        []
    );

    const fetchData = async () => {
        if (!token) return;
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams({
                q: query,
                page: page.toString(),
                per_page: perPage.toString(),
            });

            if (statusFilter) params.append('status', statusFilter);
            if (periodFilter) params.append('period', periodFilter);

            const res = await axios.get<PaginatedResponse>(`${API_URL}/admin/pledges?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setData(res.data.data);
            setTotal(res.data.total);
            setSummary(res.data.summary);
        } catch (e: any) {
            console.error(e);
            setError("Failed to load pledges data.");
        } finally {
            setLoading(false);
            if (isFirstLoad) setIsFirstLoad(false);
        }
    };

    useEffect(() => {
        const handler = setTimeout(() => { setPage(1); fetchData(); }, 400);
        return () => clearTimeout(handler);
    }, [query, statusFilter, periodFilter]);

    useEffect(() => { fetchData(); }, [page, perPage]);

    const totalPages = Math.max(1, Math.ceil(total / perPage));

    if (isFirstLoad && loading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950">
                <DashboardLoader title="Loading Pledges" subtitle="Retrieving pledge records..." />
            </div>
        );
    }

    return (
        <div className="p-6 md:p-10 min-h-screen bg-slate-50/50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 transition-colors">

            {/* Header */}
            <div className="mb-8">
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                    <div className="flex items-center gap-3 mb-1">
                        <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-sm shadow-indigo-200 dark:shadow-none">
                            <Hand className="w-6 h-6" />
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Pledges Overview</h1>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 text-sm ml-1">Track member commitments and fulfillment progress</p>
                </motion.div>
            </div>

            {/* Summary Cards */}
            {summary && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <SummaryCard
                        title="Total Pledged"
                        value={formatCurrency(summary.total_pledged)}
                        subtext={`${summary.count} active commitments`}
                        icon={Target}
                        colorClass="bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400"
                    />
                    <SummaryCard
                        title="Total Fulfilled"
                        value={formatCurrency(summary.total_fulfilled)}
                        subtext={`${((summary.total_fulfilled / summary.total_pledged) * 100 || 0).toFixed(1)}% fulfillment rate`}
                        icon={TrendingUp}
                        colorClass="bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400"
                    />
                    <SummaryCard
                        title="Remaining Balance"
                        value={formatCurrency(summary.total_remaining)}
                        subtext="Outstanding amount to be collected"
                        icon={PieChart}
                        colorClass="bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400"
                    />
                </div>
            )}

            {/* Filters */}
            <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm mb-6 flex flex-col md:flex-row items-center gap-2">
                <div className="relative flex-1 w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 w-4 h-4" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search members, account types..."
                        className="w-full pl-10 pr-4 py-2.5 bg-transparent rounded-xl text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-slate-50 dark:focus:bg-slate-800/50 transition-colors text-slate-700 dark:text-slate-200"
                    />
                </div>

                <div className="h-8 w-[1px] bg-slate-200 dark:bg-slate-800 hidden md:block" />

                <div className="flex w-full md:w-auto gap-2">
                    <div className="relative flex-1 md:w-40">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-full pl-3 pr-8 py-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-sm text-slate-600 dark:text-slate-400 focus:outline-none appearance-none cursor-pointer border border-transparent focus:border-indigo-500/30"
                        >
                            <option value="">All Statuses</option>
                            <option value="active">Active</option>
                            <option value="fulfilled">Fulfilled</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>

                    <div className="relative flex-1 md:w-40">
                        <select
                            value={periodFilter}
                            onChange={(e) => setPeriodFilter(e.target.value)}
                            className="w-full pl-3 pr-8 py-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-sm text-slate-600 dark:text-slate-400 focus:outline-none appearance-none cursor-pointer border border-transparent focus:border-indigo-500/30"
                        >
                            <option value="">All Periods</option>
                            <option value="Weekly">Weekly</option>
                            <option value="Monthly">Monthly</option>
                            <option value="Quarterly">Quarterly</option>
                            <option value="Yearly">Yearly</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Content Table */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                            <tr>
                                {['Date', 'Member', 'Pledge Types', 'Progress', 'Status'].map((h, i) => (
                                    <th key={i} className="px-6 py-4 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading && !isFirstLoad ? (
                                [...Array(5)].map((_, i) => (
                                    <tr key={i}>
                                        <td colSpan={5} className="px-6 py-4">
                                            <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-lg animate-pulse" />
                                        </td>
                                    </tr>
                                ))
                            ) : data.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-16 text-center">
                                        <div className="mx-auto w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                                            <AlertCircle className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                                        </div>
                                        <h3 className="text-slate-900 dark:text-slate-200 font-medium">No pledges found</h3>
                                        <p className="text-slate-500 dark:text-slate-500 text-sm">Try adjusting your filters</p>
                                    </td>
                                </tr>
                            ) : (
                                <AnimatePresence mode="popLayout">
                                    {data.map((pledge, index) => (
                                        <PledgeRow key={pledge.id} pledge={pledge} index={index} />
                                    ))}
                                </AnimatePresence>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Footer Pagination */}
                <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/30 dark:bg-slate-900/50">
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium hidden sm:block">
                        Showing {data.length} of {total} records
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page <= 1 || loading}
                            className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 disabled:opacity-50 shadow-sm transition-all"
                        >
                            <ChevronLeft className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                        </button>
                        <span className="px-4 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-700 dark:text-white shadow-sm">
                            {page}
                        </span>
                        <button
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            disabled={page >= totalPages || loading}
                            className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 disabled:opacity-50 shadow-sm transition-all"
                        >
                            <ChevronRight className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PledgesPage;
