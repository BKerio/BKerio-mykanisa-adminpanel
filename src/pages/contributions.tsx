import { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import dayjs from 'dayjs';
import {
  Search,
  Filter,
  Wallet,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Copy,
  Banknote,
  Heart,
  Sprout,
  Building,
  Gift,
  ChevronLeft,
  ChevronRight,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import DashboardLoader from '@/lib/loader';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import logo from '@/assets/icon.png';

// --- Types ---
interface Member {
  id: number;
  full_name: string;
  e_kanisa_number: string;
  congregation: string;
}

interface PaymentItem {
  congregation: string | undefined;
  id: number;
  amount: number;
  status: string;
  created_at: string;
  mpesa_receipt_number?: string;
  account_reference?: string;
  member: Member | null;
}

interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

// --- Helpers ---

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    minimumFractionDigits: 0,
  }).format(amount);
};

const getContributionType = (ref?: string) => {
  if (!ref) return { label: 'General Giving', icon: Wallet, color: 'text-slate-600 bg-slate-100 dark:text-slate-400 dark:bg-slate-800' };

  if (ref.endsWith('T')) return { label: 'Tithe', icon: Banknote, color: 'text-blue-700 bg-blue-50 dark:text-blue-400 dark:bg-blue-900/30' };
  if (ref.endsWith('O')) return { label: 'Offering', icon: Gift, color: 'text-indigo-700 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-900/30' };
  if (ref.endsWith('D')) return { label: 'Development', icon: Building, color: 'text-slate-700 bg-slate-100 dark:text-slate-300 dark:bg-slate-800' };
  if (ref.endsWith('TG')) return { label: 'Thanksgiving', icon: Heart, color: 'text-blue-900 bg-blue-100 dark:text-blue-300 dark:bg-blue-800' };
  if (ref.endsWith('FF')) return { label: 'First Fruit', icon: Sprout, color: 'text-sky-700 bg-sky-50 dark:text-sky-400 dark:bg-sky-900/30' };

  return { label: 'General', icon: Wallet, color: 'text-slate-600 bg-slate-100 dark:text-slate-400 dark:bg-slate-800' };
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800/50">
          <CheckCircle2 className="w-3 h-3" /> Successful
        </span>
      );
    case 'pending':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800/50">
          <Clock className="w-3 h-3" /> Pending
        </span>
      );
    case 'failed':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/50">
          <XCircle className="w-3 h-3" /> Failed
        </span>
      );
    default:
      return <span className="text-slate-500 dark:text-slate-400 capitalize">{status}</span>;
  }
};

// --- Sub-Component: Transaction Row ---

const TransactionRow = ({ payment, index }: { payment: PaymentItem; index: number }) => {
  const typeInfo = getContributionType(payment.account_reference);
  const memberName = payment.member?.full_name || 'Anonymous / Guest';
  const initials = memberName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

  return (
    <motion.tr
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="group border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
    >
      {/* 1. Date Column */}
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
          <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20 transition-colors">
            <Calendar className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{dayjs(payment.created_at).format('DD MMM YYYY')}</span>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">{dayjs(payment.created_at).format('h:mm A')}</span>
          </div>
        </div>
      </td>

      {/* 2. Member Details */}
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold ${payment.member ? 'bg-blue-950 dark:bg-blue-800 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
            {initials}
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">{memberName}</div>
            <div className="text-xs text-slate-500 dark:text-slate-500 font-mono">
              {payment.member?.e_kanisa_number || payment.account_reference?.split('-')[0] || 'N/A'}
            </div>
          </div>
        </div>
      </td>

      {/* 3. Account Type(s) */}
      <td className="px-6 py-4">
        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold ${typeInfo.color}`}>
          <typeInfo.icon className="w-3.5 h-3.5" />
          {typeInfo.label}
        </div>
      </td>

      {/* 4. Amount */}
      <td className="px-6 py-4 text-right">
        <div className="text-sm font-bold text-slate-900 dark:text-white font-mono tracking-tight">
          {formatCurrency(payment.amount)}
        </div>
      </td>

      {/* 5. Status */}
      <td className="px-6 py-4 text-center">
        {getStatusBadge(payment.status)}
      </td>

      {/* 6. M-Pesa Receipt Ref */}
      <td className="px-6 py-4 text-right">
        <div className="inline-flex items-center gap-2 px-3 py-1 border border-dashed border-slate-300 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-800 font-mono text-xs text-slate-600 dark:text-slate-400 group-hover:border-blue-300 dark:group-hover:border-blue-700 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors cursor-pointer select-all" title="Copy Receipt">
          {payment.mpesa_receipt_number || 'NO-REF'}
          <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </td>
    </motion.tr>
  );
};

// --- Main Component ---

const ContributionsPage = () => {
  const API_URL = import.meta.env.VITE_API_URL;
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [selectedCongregation, setSelectedCongregation] = useState("");
  const [congregations, setCongregations] = useState<string[]>([]);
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
        status: 'confirmed' // Always filter for successful contributions
      });
      if (selectedCongregation) params.append('congregation', selectedCongregation);

      const payRes = await axios.get<Paginated<PaymentItem>>(`${API_URL}/admin/contributions?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPayments(payRes.data.data);
      setTotal(payRes.data.total);

      if (congregations.length === 0) {
        const metaRes = await axios.get<string[]>(`${API_URL}/admin/contributions-meta/congregations`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCongregations(metaRes.data);
      }
    } catch (e: any) {
      setError(e?.response?.data?.message || "Failed to load financial data.");
    } finally {
      setLoading(false);
      if (isFirstLoad) setIsFirstLoad(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => { setPage(1); fetchData(); }, 400);
    return () => clearTimeout(handler);
  }, [query, selectedCongregation]);

  useEffect(() => { fetchData(); }, [page, perPage]);

  const handleExportPdf = async () => {
    if (!token) return;

    try {
      // Fetch all confirmed contributions (ignoring pagination for export)
      const params = new URLSearchParams({
        q: query,
        per_page: '1000', // Fetch a large number to get all records
        status: 'confirmed'
      });
      if (selectedCongregation) params.append('congregation', selectedCongregation);

      const res = await axios.get<Paginated<PaymentItem>>(`${API_URL}/admin/contributions?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const exportData = res.data.data;
      const doc = new jsPDF();

      // Add Logo / Watermark
      const addWatermark = (pdfDoc: jsPDF) => {
        const totalPages = (pdfDoc as any).internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
          pdfDoc.setPage(i);
          // Set low opacity for watermark
          pdfDoc.saveGraphicsState();
          pdfDoc.setGState(new (pdfDoc as any).GState({ opacity: 0.1 }));

          const pageWidth = pdfDoc.internal.pageSize.getWidth();
          const pageHeight = pdfDoc.internal.pageSize.getHeight();
          const imgWidth = 100;
          const imgHeight = 100;
          const x = (pageWidth - imgWidth) / 2;
          const y = (pageHeight - imgHeight) / 2;

          try {
            pdfDoc.addImage(logo, 'PNG', x, y, imgWidth, imgHeight);
          } catch (e) {
            console.error('Watermark error:', e);
          }
          pdfDoc.restoreGraphicsState();
        }
      };

      // Header
      doc.setFontSize(22);
      doc.setTextColor(15, 23, 42); // slate-900
      doc.text('Financial Contributions Report', 14, 22);

      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Generated on: ${dayjs().format('DD MMM YYYY, h:mm A')}`, 14, 30);
      doc.text(`Filtered by: ${selectedCongregation || 'All Congregations'}`, 14, 35);

      const tableColumn = ["Date", "Member Name", "Kanisa No.", "Reference", "Amount (KES)", "Receipt"];
      const tableRows = exportData.map(p => [
        dayjs(p.created_at).format('DD/MM/YYYY'),
        p.member?.full_name || 'Anonymous',
        p.member?.e_kanisa_number || 'N/A',
        p.account_reference || 'N/A',
        p.amount.toLocaleString(),
        p.mpesa_receipt_number || 'N/A'
      ]);

      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 45,
        theme: 'striped',
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
        styles: { fontSize: 9, cellPadding: 3 },
        columnStyles: {
          4: { halign: 'right' },
          5: { fontStyle: 'bold' }
        }
      });

      // Add watermark to all pages after table generation
      addWatermark(doc);

      doc.save(`Contributions_Report_${dayjs().format('YYYY-MM-DD')}.pdf`);
    } catch (e) {
      console.error('Export failed:', e);
      alert('Failed to export PDF');
    }
  };

  const handleExportExcel = async () => {
    if (!token) return;

    try {
      const params = new URLSearchParams({
        q: query,
        per_page: '1000',
        status: 'confirmed',
      });
      if (selectedCongregation) params.append('congregation', selectedCongregation);

      const res = await axios.get<Paginated<PaymentItem>>(
        `${API_URL}/admin/contributions?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const exportData = res.data.data;

      const worksheetData = exportData.map((p) => {
        const typeInfo = getContributionType(p.account_reference);
        return {
          Date: dayjs(p.created_at).format('YYYY-MM-DD'),
          Time: dayjs(p.created_at).format('HH:mm'),
          'Member Name': p.member?.full_name || 'Anonymous / Guest',
          'Kanisa Number': p.member?.e_kanisa_number || 'N/A',
          Congregation: p.member?.congregation || p.congregation || 'N/A',
          Reference: p.account_reference || 'N/A',
          'Contribution Type': typeInfo.label,
          Amount: p.amount,
          Status: p.status,
          'M-Pesa Receipt': p.mpesa_receipt_number || 'N/A',
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(worksheetData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Contributions');

      XLSX.writeFile(
        workbook,
        `Contributions_Report_${dayjs().format('YYYY-MM-DD')}.xlsx`
      );
    } catch (e) {
      console.error('Excel export failed:', e);
      alert('Failed to export Excel');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  if (isFirstLoad && loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950">
        <DashboardLoader
          title="Loading Financial Data"
          subtitle="Retrieving transactions and records..."
        />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 min-h-screen bg-slate-50/50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 transition-colors">

      {/* --- Header --- */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2.5 bg-blue-950 dark:bg-blue-900 text-white rounded-xl shadow-sm">
              <Wallet className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Financial Contributions</h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm ml-1">Monitor real-time giving, tithes, and offerings</p>
        </motion.div>

        <div className="flex gap-3">
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all shadow-sm"
          >
            <Download className="w-4 h-4" />
            Export Excel
          </button>
          <button
            onClick={handleExportPdf}
            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 text-sm font-medium rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-blue-900 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-900 transition-all shadow-sm"
          >
            <Download className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* --- Toolbar --- */}
      <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm mb-6 flex flex-col md:flex-row items-center gap-2">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 w-4 h-4" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by member, receipt, or reference..."
            className="w-full pl-10 pr-4 py-2.5 bg-transparent rounded-xl text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-slate-50 dark:focus:bg-slate-800/50 transition-colors text-slate-700 dark:text-slate-200"
          />
        </div>

        <div className="h-8 w-[1px] bg-slate-200 dark:bg-slate-800 hidden md:block" />

        <div className="relative w-full md:w-64">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 w-4 h-4" />
          <select
            value={selectedCongregation}
            onChange={(e) => setSelectedCongregation(e.target.value)}
            className="w-full pl-10 pr-8 py-2.5 bg-transparent rounded-xl text-sm text-slate-600 dark:text-slate-400 focus:outline-none focus:bg-slate-50 dark:focus:bg-slate-800/50 appearance-none cursor-pointer"
          >
            <option value="" className="dark:bg-slate-900">All Congregations</option>
            {congregations.map((c) => <option key={c} value={c} className="dark:bg-slate-900">{c}</option>)}
          </select>
        </div>
      </div>

      {/* --- Error State --- */}
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 text-sm font-medium">
          {error}
        </div>
      )}

      {/* --- Data Table --- */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
              <tr>
                {['Date', 'Member Details', 'Account Type(s)', 'Amount', 'Status', 'M-Pesa Receipt Ref'].map((h, i) => (
                  <th key={i} className={`px-6 py-4 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider ${h === 'Amount' || h === 'M-Pesa Receipt Ref' ? 'text-right' : ''} ${h === 'Status' ? 'text-center' : ''}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
              {loading && !isFirstLoad ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-full animate-pulse"></div>
                        <div className="space-y-2 flex-1">
                          <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/3 animate-pulse"></div>
                          <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/4 animate-pulse"></div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <div className="mx-auto w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                      <Search className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                    </div>
                    <h3 className="text-slate-900 dark:text-slate-200 font-medium">No contributions found</h3>
                    <p className="text-slate-500 dark:text-slate-500 text-sm">Try adjusting your filters</p>
                  </td>
                </tr>
              ) : (
                <AnimatePresence mode="popLayout">
                  {payments.map((payment, index) => (
                    <TransactionRow key={payment.id} payment={payment} index={index} />
                  ))}
                </AnimatePresence>
              )}
            </tbody>
          </table>
        </div>

        {/* --- Footer --- */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50/30 dark:bg-slate-900/50">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Showing <span className="text-slate-900 dark:text-white font-bold">{payments.length}</span> of <span className="text-slate-900 dark:text-white font-bold">{total}</span> transactions
          </div>

          <div className="flex items-center gap-2">
            <select
              value={perPage}
              onChange={(e) => setPerPage(Number(e.target.value))}
              className="mr-2 bg-transparent text-xs font-medium text-slate-500 dark:text-slate-400 focus:outline-none cursor-pointer"
            >
              <option value={10} className="dark:bg-slate-900">10 / page</option>
              <option value={20} className="dark:bg-slate-900">20 / page</option>
              <option value={50} className="dark:bg-slate-900">50 / page</option>
            </select>

            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-blue-200 dark:hover:border-blue-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
            >
              <ChevronLeft className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            </button>
            <span className="px-4 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-700 dark:text-white shadow-sm">
              {page}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-blue-200 dark:hover:border-blue-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
            >
              <ChevronRight className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContributionsPage;