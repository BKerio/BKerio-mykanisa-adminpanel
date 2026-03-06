import { useEffect, useRef, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import {
  QrCode,
  Users,
  Play,
  Square,
  Clock,
  MapPin,
  Scan,
  FileSpreadsheet,
  FileText,
  CalendarDays,
  RefreshCw,
  ChevronDown,
  TrendingUp,
  Activity,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import dayjs from "dayjs";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// Types
interface ScannedMember {
  id: number;
  e_kanisa_number: string;
  full_name: string;
  congregation?: string;
  parish?: string;
  presbytery?: string;
  phone?: string;
  email?: string;
  baptized?: boolean;
  taking_holy_communion?: boolean;
  event_type?: string;
  event_date?: string;
  scannedAt: Date;
}

interface QRData {
  type: string;
  member_id: number;
  e_kanisa_number: string;
  full_name: string;
  congregation: string;
  parish: string;
  presbytery: string;
  phone: string;
  baptized: boolean;
  taking_holy_communion: boolean;
}

const EVENT_TYPES = ["Sunday Service", "Holy Communion", "Weekly Meeting", "AGM", "Other"];

const AttendancePage = () => {
  const API_URL = import.meta.env.VITE_API_URL;
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const scannerInputRef = useRef<HTMLInputElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedMembers, setScannedMembers] = useState<ScannedMember[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastScanTime, setLastScanTime] = useState<number>(0);

  // Timer State
  const [scanEndTime, setScanEndTime] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>("");

  // Date Filters
  const [startDate, setStartDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [endDate, setEndDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [isLoading, setIsLoading] = useState(false);

  // Event Selection
  const [selectedEventType, setSelectedEventType] = useState("Sunday Service");
  const [customEventType, setCustomEventType] = useState("");

  // Fetch Attendance Data
  const fetchAttendance = async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const response = await axios.get(`${API_URL}/admin/attendance`, {
        params: {
          start_date: startDate,
          end_date: endDate,
        },
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.data) {
        const mappedData = response.data.data.map((item: any) => ({
          id: item.member_id,
          e_kanisa_number: item.e_kanisa_number,
          full_name: item.full_name,
          congregation: item.congregation,
          scannedAt: new Date(item.scanned_at),
          event_type: item.event_type,
          event_date: item.event_date,
          // Map other fields if available in backend response, otherwise they might be missing
          phone: "",
          email: "",
          baptized: false,
          taking_holy_communion: false
        }));
        setScannedMembers(mappedData);
      }
    } catch (err) {
      console.error("Failed to fetch attendance:", err);
      // Don't alert on initial load if empty, just log
    } finally {
      setIsLoading(false);
    }
  };

  // Initial Fetch on Date Change or Mount
  useEffect(() => {
    fetchAttendance();
  }, [startDate, endDate]);


  // Start scanning - focus input field
  const startScanning = async () => {
    // Ask for duration
    const { value: minutes } = await Swal.fire({
      title: 'Set Session Duration',
      input: 'number',
      inputLabel: 'Enter duration in minutes',
      inputPlaceholder: 'e.g., 60',
      inputValue: 60,
      showCancelButton: true,
      confirmButtonColor: '#0A1F44',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Start Session',
      inputValidator: (value) => {
        if (!value || parseInt(value) <= 0) {
          return 'Please enter a valid duration (greater than 0)';
        }
        return null;
      }
    });

    if (minutes) {
      const duration = parseInt(minutes) * 60 * 1000;
      const endTime = Date.now() + duration;
      setScanEndTime(endTime);

      setIsScanning(true);
      setError(null);
      // Focus the input field after a short delay to ensure it's rendered
      setTimeout(() => {
        scannerInputRef.current?.focus();
      }, 100);
    }
  };

  // Timer Effect
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isScanning && scanEndTime) {
      interval = setInterval(() => {
        const now = Date.now();
        const diff = scanEndTime - now;

        if (diff <= 0) {
          // Time Expired
          clearInterval(interval);
          stopScanning();
          Swal.fire({
            icon: 'info',
            title: 'Session Ended',
            text: 'The allocated time for attendance taking has ellapsed.',
            confirmButtonColor: '#0A1F44'
          });
          setTimeLeft("00:00");
        } else {
          // Format time left
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          setTimeLeft(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        }
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isScanning, scanEndTime]);

  // Stop scanning
  const stopScanning = () => {
    setIsScanning(false);
    setScanEndTime(null); // Reset timer
    setTimeLeft("");
    if (scannerInputRef.current) {
      scannerInputRef.current.value = "";
      scannerInputRef.current.blur();
    }
  };

  // Handle QR Code Scan from external scanner
  const handleQRScan = async (qrDataString: string) => {
    try {
      // Parse QR data
      const qrData: QRData = JSON.parse(qrDataString);

      // Validate QR data structure
      if (qrData.type !== "PCEA_MEMBER" || !qrData.member_id || !qrData.e_kanisa_number) {
        Swal.fire({
          icon: "error",
          title: "Invalid QR Code",
          text: "This QR code is not a valid PCEA member card.",
          confirmButtonColor: "#0A1F44",
          timer: 2000,
        });
        return;
      }

      // Check Time Expiry (Double check)
      if (scanEndTime && Date.now() > scanEndTime) {
        stopScanning();
        Swal.fire({
          icon: 'error',
          title: 'Time Expired',
          text: 'Cannot process scan. The session has ended.',
          confirmButtonColor: '#0A1F44'
        });
        return;
      }

      // Determine final event type
      const finalEventType = selectedEventType === "Other" ? customEventType : selectedEventType;

      if (!finalEventType) {
        Swal.fire({
          icon: "warning",
          title: "Event Type Required",
          text: "Please enter an event name for 'Other'.",
          confirmButtonColor: "#0A1F44",
        });
        return;
      }

      // --- VALIDATION LOGIC ---
      if (selectedEventType === "Holy Communion") {
        // Check eligibility
        if (!qrData.baptized || !qrData.taking_holy_communion) {
          Swal.fire({
            icon: "error",
            title: "Not Eligible",
            html: `
                    <div class="text-center">
                        <p class="mb-2">Member <b>${qrData.full_name}</b> is not eligible for Holy Communion.</p>
                        <div class="flex flex-col gap-1 text-sm text-red-600 bg-red-50 p-3 rounded-lg text-left">
                            <p>• Baptized: <b>${qrData.baptized ? "Yes" : "No"}</b></p>
                            <p>• Taking Communion: <b>${qrData.taking_holy_communion ? "Yes" : "No"}</b></p>
                        </div>
                    </div>
                  `,
            confirmButtonColor: "#EF4444", // Red
          });

          // Clear input and refocus
          if (scannerInputRef.current) {
            scannerInputRef.current.value = "";
            scannerInputRef.current.focus();
          }
          return; // STOP execution
        }
      }

      // Send immediate request to mark single attendance
      if (token) {
        try {
          const res = await axios.post(
            `${API_URL}/admin/attendance/mark-single`,
            {
              member_id: qrData.member_id,
              e_kanisa_number: qrData.e_kanisa_number,
              full_name: qrData.full_name,
              phone: qrData.phone,
              event_type: finalEventType,
              event_date: new Date().toISOString().split("T")[0],
            },
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          if (res.data.status === 200) {
            const isNew = res.data.data.was_recently_created;

            if (isNew) {
              // SUCCESS - New Scan
              Swal.fire({
                icon: "success",
                title: "Attendance Marked!",
                html: `
                      <div class="text-center">
                        <p class="text-lg font-bold text-slate-800 mb-2">${qrData.full_name}</p>
                        <p class="text-sm text-slate-600">E-Kanisa: ${qrData.e_kanisa_number}</p>
                        <p class="text-xs text-blue-800 font-semibold mt-1 bg-blue-50 inline-block px-2 py-0.5 rounded">${finalEventType}</p>
                        ${res.data.data.sms_sent ? `<p class="text-xs text-green-600 mt-2">✓ SMS notification sent</p>` : ''}
                      </div>
                    `,
                confirmButtonColor: "#0A1F44",
                timer: 2000,
                showConfirmButton: false,
                customClass: {
                  popup: "rounded-2xl",
                },
              });
            } else {
              // WARNING - Already Marked
              Swal.fire({
                icon: "warning",
                title: "Already Marked",
                html: `
                      <div class="text-center">
                        <p class="mb-2 text-slate-600">Member <b>${qrData.full_name}</b> is already marked present for:</p>
                        <p class="font-bold text-slate-800">${finalEventType}</p>
                        <p class="text-xs text-slate-400 mt-2">No duplicate SMS sent.</p>
                      </div>
                    `,
                confirmButtonColor: "#F59E0B", // Amber-500
                timer: 2500,
                showConfirmButton: false,
                customClass: {
                  popup: "rounded-2xl border-2 border-amber-100",
                },
              });
            }

            // Refresh list to show new addition
            fetchAttendance();
          }

        } catch (err: any) {
          console.error("Failed to mark attendance:", err);
          Swal.fire({
            icon: "error",
            title: "Error",
            text: err?.response?.data?.message || "Failed to mark attendance.",
            confirmButtonColor: "#0A1F44",
          });
        }
      }

      // Clear input field for next scan
      if (scannerInputRef.current) {
        scannerInputRef.current.value = "";
        scannerInputRef.current.focus();
      }
    } catch (err: any) {
      console.error("Error parsing QR data:", err);
      // Only show error if it looks like a failed parse of a JSON string, ignore empty/partial scans
      if (qrDataString.trim().startsWith('{')) {
        Swal.fire({
          icon: "error",
          title: "Invalid QR Code",
          text: "Could not read QR code data. Please try again.",
          confirmButtonColor: "#0A1F44",
          timer: 2000,
        });
      }
      // Clear input field
      if (scannerInputRef.current) {
        scannerInputRef.current.value = "";
        scannerInputRef.current.focus();
      }
    }
  };

  // Handle input from external scanner
  const handleScannerInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.trim();

    // External scanners typically send data with Enter key or after a delay
    // We'll detect when a complete JSON string is entered
    if (value.length > 0) {
      // Check if it looks like JSON
      if (value.startsWith("{") && value.endsWith("}")) {
        const now = Date.now();
        // Debounce: if scan happened within 500ms, it's likely the same scan
        if (now - lastScanTime > 500) {
          setLastScanTime(now);
          handleQRScan(value);
        }
      }
    }
  };

  // Handle key press (for Enter key from scanner)
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const value = e.currentTarget.value.trim();
      if (value.length > 0) {
        e.preventDefault();
        const now = Date.now();
        if (now - lastScanTime > 500) {
          setLastScanTime(now);
          handleQRScan(value);
        }
      }
    }
  };


  // Export to Excel
  const exportToExcel = () => {
    if (scannedMembers.length === 0) {
      Swal.fire("No Data", "There is no attendance data to export.", "info");
      return;
    }

    const dataToExport = scannedMembers.map((m, index) => ({
      "No.": index + 1,
      "Full Name": m.full_name,
      "E-Kanisa Number": m.e_kanisa_number,
      "Congregation": m.congregation || "N/A",
      "Event Type": m.event_type || "N/A",
      "Event Date": m.event_date || "N/A",
      "Time Scanned": dayjs(m.scannedAt).format("HH:mm:ss"),
      "Date Scanned": dayjs(m.scannedAt).format("YYYY-MM-DD"),
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Attendance");

    const fileName = `Attendance_Report_${startDate}_to_${endDate}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  // Export to PDF
  const exportToPDF = () => {
    if (scannedMembers.length === 0) {
      Swal.fire("No Data", "There is no attendance data to export.", "info");
      return;
    }

    const doc = new jsPDF();

    // Add Title
    doc.setFontSize(18);
    doc.text("PCEA Church - Attendance Report", 14, 20);

    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Period: ${startDate} to ${endDate}`, 14, 30);
    doc.text(`Generated: ${dayjs().format("DD MMM YYYY, HH:mm")}`, 14, 36);

    const tableColumn = ["No.", "Name", "E-Kanisa", "Congregation", "Event", "Date", "Time"];
    const tableRows = scannedMembers.map((m, index) => [
      index + 1,
      m.full_name,
      m.e_kanisa_number,
      m.congregation || "-",
      m.event_type || "-",
      m.event_date || "-",
      dayjs(m.scannedAt).format("HH:mm"),
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 45,
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [10, 31, 68] }, // Blue-950
    });

    doc.save(`Attendance_Report_${startDate}_to_${endDate}.pdf`);
  };


  // Auto-focus input when scanning starts
  useEffect(() => {
    if (isScanning) {
      const timer = setTimeout(() => {
        scannerInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isScanning]);

  // Derived Stats
  const totalScans = scannedMembers.length;
  const uniqueEvents = new Set(scannedMembers.map((m) => m.event_type)).size;
  const latestScan = scannedMembers.length > 0
    ? scannedMembers.reduce((latest, current) =>
      new Date(current.scannedAt) > new Date(latest.scannedAt) ? current : latest
    )
    : null;

  return (
    <div className="p-6 md:p-10 bg-gradient-to-br from-slate-50 to-blue-50/50 dark:from-slate-950 dark:to-slate-900 min-h-screen font-sans text-slate-900 dark:text-slate-100 transition-colors relative">
      {/* Decorative background blur */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/10 dark:bg-blue-600/5 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-indigo-500/10 dark:bg-indigo-600/5 rounded-full blur-[120px] pointer-events-none -z-10" />

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2.5 bg-blue-950 dark:bg-blue-900 text-white rounded-xl shadow-sm">
              <QrCode className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Digital Attendance
            </h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm ml-1">
            Scan QR codes and manage attendance records
          </p>

          {isScanning && timeLeft && (
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg border border-red-100 dark:border-red-900/30 animate-pulse">
              <Clock className="w-4 h-4" />
              <span className="text-sm font-bold font-mono">{timeLeft} remaining</span>
            </div>
          )}

        </motion.div>

        <div className="flex flex-wrap gap-3 items-center">

          {/* Event Type Selection */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <select
                value={selectedEventType}
                onChange={(e) => setSelectedEventType(e.target.value)}
                className="appearance-none pl-3 pr-8 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-950/20"
              >
                {EVENT_TYPES.map(type => (
                  <option key={type} value={type} className="dark:bg-slate-900">{type}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
            </div>

            {selectedEventType === "Other" && (
              <input
                type="text"
                placeholder="Enter Event Name"
                value={customEventType}
                onChange={(e) => setCustomEventType(e.target.value)}
                className="w-40 px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-950/20"
              />
            )}
          </div>

          {/* Filters */}
          <div className="flex items-center bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm h-[42px]">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <CalendarDays className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              </div>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-sm border-none bg-transparent focus:ring-0 text-slate-700 dark:text-slate-200"
              />
            </div>
            <span className="text-slate-300 dark:text-slate-700">-</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="pl-3 pr-3 py-1.5 text-sm border-none bg-transparent focus:ring-0 text-slate-700 dark:text-slate-200"
            />
            <button
              onClick={fetchAttendance}
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400 transition-colors"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {!isScanning ? (
            <button
              onClick={startScanning}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-950 dark:bg-blue-800 text-white rounded-xl hover:bg-blue-900 dark:hover:bg-blue-700 transition-all shadow-sm active:scale-95 font-medium"
            >
              <Play className="w-5 h-5" />
              Start Scanning
            </button>
          ) : (
            <button
              onClick={stopScanning}
              className="flex items-center gap-2 px-5 py-2.5 bg-red-600 dark:bg-red-700 text-white rounded-xl hover:bg-red-700 dark:hover:bg-red-600 transition-all shadow-sm active:scale-95 font-medium"
            >
              <Square className="w-5 h-5" />
              Stop Scanning
            </button>
          )}
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-2xl rounded-3xl p-6 border border-white/50 dark:border-slate-800/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:hover:shadow-[0_8px_30px_rgb(0,0,0,0.3)] transition-all group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/40 dark:to-blue-800/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="px-3 py-1 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 text-xs font-semibold rounded-full flex items-center gap-1 shadow-sm">
              <TrendingUp className="w-3 h-3" />
              Live
            </div>
          </div>
          <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">Total Scans Today</h3>
          <p className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">{totalScans}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-2xl rounded-3xl p-6 border border-white/50 dark:border-slate-800/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:hover:shadow-[0_8px_30px_rgb(0,0,0,0.3)] transition-all group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-900/40 dark:to-indigo-800/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <CalendarDays className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            </div>
          </div>
          <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">Events Tracked</h3>
          <p className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">{uniqueEvents}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-2xl rounded-3xl p-6 border border-white/50 dark:border-slate-800/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:hover:shadow-[0_8px_30px_rgb(0,0,0,0.3)] transition-all group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/40 dark:to-amber-800/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <Clock className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
          <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">Latest Scan Record</h3>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {latestScan ? dayjs(latestScan.scannedAt).format("HH:mm:ss") : "--:--:--"}
          </p>
          {latestScan && (
            <p className="text-xs text-slate-400 dark:text-slate-500 truncate max-w-[200px] mt-1">
              {latestScan.full_name}
            </p>
          )}
        </motion.div>
      </div>

      {/* Actions Bar */}
      <div className="flex justify-end gap-3 mb-6 relative z-10">
        <button
          onClick={exportToExcel}
          disabled={scannedMembers.length === 0}
          className="flex items-center gap-2 px-4 py-2.5 bg-white/80 dark:bg-slate-900/80 hover:bg-green-50 dark:hover:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900/30 rounded-xl transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed text-sm font-bold backdrop-blur-lg"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Export Excel
        </button>
        <button
          onClick={exportToPDF}
          disabled={scannedMembers.length === 0}
          className="flex items-center gap-2 px-4 py-2.5 bg-white/80 dark:bg-slate-900/80 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/30 rounded-xl transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed text-sm font-bold backdrop-blur-lg"
        >
          <FileText className="w-4 h-4" />
          Export PDF
        </button>
      </div>

      {/* Scanner Input Section */}
      {isScanning && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 relative z-10"
        >
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)] border-2 border-blue-500/20 dark:border-blue-500/30 p-8 relative overflow-hidden group">
            {/* Animated background rings for scanning */}
            <div className="absolute top-1/2 right-10 -translate-y-1/2 pointer-events-none opacity-20 dark:opacity-30">
              <div className="w-32 h-32 rounded-full border border-blue-500/50 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite]"></div>
              <div className="w-48 h-48 rounded-full border border-blue-500/30 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite]" style={{ animationDelay: '0.4s' }}></div>
              <div className="w-64 h-64 rounded-full border border-blue-500/10 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite]" style={{ animationDelay: '0.8s' }}></div>
              <Activity className="w-12 h-12 text-blue-600 dark:text-blue-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
            </div>

            <div className="flex items-center gap-4 mb-6 relative z-10">
              <div className="p-3 bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl shadow-lg shadow-blue-500/30">
                <Scan className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  Scanner Active
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                  </span>
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                  Listening for <span className="text-blue-600 dark:text-blue-400 font-bold">{selectedEventType === "Other" ? customEventType : selectedEventType}</span>...
                </p>
              </div>
            </div>
            <div className="relative z-10 max-w-2xl">
              <input
                ref={scannerInputRef}
                type="text"
                onChange={handleScannerInput}
                onKeyPress={handleKeyPress}
                placeholder="Scan QR code here..."
                className="w-full px-5 py-4 text-base border-2 border-blue-200 dark:border-blue-800/60 rounded-2xl focus:border-blue-600 dark:focus:border-blue-500 focus:ring-4 focus:ring-blue-600/10 dark:focus:ring-blue-500/20 outline-none transition-all bg-white/50 dark:bg-slate-950/50 backdrop-blur-sm text-slate-900 dark:text-slate-100 shadow-inner placeholder:text-slate-400"
                autoFocus
                autoComplete="off"
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <div className="px-3 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-lg text-xs font-bold uppercase tracking-wider backdrop-blur-md">
                  Focus Here
                </div>
              </div>
            </div>
            {error && (
              <div className="mt-4 p-4 bg-red-50/80 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-xl text-red-700 dark:text-red-400 text-sm font-medium backdrop-blur-md relative z-10 max-w-2xl">
                {error}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Attendance List */}
      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] border border-white/50 dark:border-slate-800/50 overflow-hidden relative z-10 transition-all">
        <div className="p-6 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/40 dark:bg-slate-800/20 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/40 dark:to-blue-800/20 rounded-2xl shadow-sm">
                <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Attendance Record</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                  {scannedMembers.length} record{scannedMembers.length !== 1 ? "s" : ""} securely logged
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto p-2">
          {scannedMembers.length === 0 ? (
            <div className="text-center py-24">
              <div className="inline-flex p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/50 text-slate-300 dark:text-slate-600 mb-4 shadow-inner">
                <QrCode className="w-12 h-12" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-200 mb-2">
                No attendance records found
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm max-w-sm mx-auto">
                {isScanning
                  ? "Awaiting your first scan. Point the scanner at a valid member card."
                  : "Try adjusting the date filters or start a new scanning session."}
              </p>
            </div>
          ) : (
            <table className="min-w-full border-separate border-spacing-y-2 px-4 pb-4">
              <thead>
                <tr className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                  <th className="px-4 pb-2 pt-4 text-left font-semibold">No.</th>
                  <th className="px-4 pb-2 pt-4 text-left font-semibold">Member</th>
                  <th className="px-4 pb-2 pt-4 text-left font-semibold">E-Kanisa No.</th>
                  <th className="px-4 pb-2 pt-4 text-left font-semibold">Event</th>
                  <th className="px-4 pb-2 pt-4 text-left font-semibold">Location</th>
                  <th className="px-4 pb-2 pt-4 text-left font-semibold">Time</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="popLayout">
                  {scannedMembers.map((member, index) => (
                    <motion.tr
                      key={`${member.e_kanisa_number}-${index}`}
                      initial={{ opacity: 0, y: 15, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: Math.min(index * 0.05, 0.5), type: 'spring', bounce: 0.4 }}
                      className="group relative bg-white dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm hover:shadow-md transition-all duration-300"
                    >
                      <td className="p-4 rounded-l-2xl border-y border-l border-transparent group-hover:border-slate-100 dark:group-hover:border-slate-700">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center font-bold text-sm shadow-inner group-hover:bg-blue-600 group-hover:text-white transition-colors">
                          {index + 1}
                        </div>
                      </td>
                      <td className="p-4 border-y border-transparent group-hover:border-slate-100 dark:group-hover:border-slate-700">
                        <div>
                          <div className="font-bold text-slate-900 dark:text-slate-100 text-[15px] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                            {member.full_name}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 border-y border-transparent group-hover:border-slate-100 dark:group-hover:border-slate-700">
                        <div className="inline-flex items-center px-2.5 py-1 rounded-md bg-slate-50 dark:bg-slate-900/50 text-xs text-slate-600 dark:text-slate-400 font-mono font-medium border border-slate-200/50 dark:border-slate-700/50">
                          {member.e_kanisa_number}
                        </div>
                      </td>
                      <td className="p-4 border-y border-transparent group-hover:border-slate-100 dark:group-hover:border-slate-700">
                        <div className="flex flex-col items-start">
                          <span className="inline-flex items-center px-2 py-1 bg-blue-50/50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded text-xs font-semibold mb-1">
                            {member.event_type}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-500 font-medium tracking-wide">
                            {dayjs(member.event_date).format("MMM DD, YYYY")}
                          </span>
                        </div>
                      </td>
                      <td className="p-4 border-y border-transparent group-hover:border-slate-100 dark:group-hover:border-slate-700">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 px-2 py-1 rounded-full w-max">
                            <MapPin className="w-3 h-3 mr-1 text-slate-400 dark:text-slate-500" />
                            {member.congregation || "N/A"}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 rounded-r-2xl border-y border-r border-transparent group-hover:border-slate-100 dark:group-hover:border-slate-700">
                        <div className="flex items-center text-sm font-semibold text-slate-700 dark:text-slate-300">
                          <Clock className="w-4 h-4 mr-1.5 text-blue-500/70 dark:text-blue-400/70" />
                          {dayjs(member.scannedAt).format("HH:mm:ss")}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default AttendancePage;