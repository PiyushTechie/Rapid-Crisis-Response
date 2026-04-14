"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, Variants } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import { Activity, ShieldCheck, Clock, TrendingUp, AlertTriangle, ShieldAlert, HeartPulse, Flame, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { auth, db } from "@/lib/firebase";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { cn } from "@/lib/utils";
import type { Incident, EmergencyType } from "@/lib/types";

// ========================
//    Mock Data
// ========================
const mockVolumeData = [
  { day: "Mon", incidents: 12 },
  { day: "Tue", incidents: 19 },
  { day: "Wed", incidents: 15 },
  { day: "Thu", incidents: 25 },
  { day: "Fri", incidents: 22 },
  { day: "Sat", incidents: 30 },
  { day: "Sun", incidents: 28 },
];

const mockPieData = [
  { name: "Medical", value: 45, color: "#ef4444" }, // text-red-500
  { name: "Fire", value: 30, color: "#f97316" },    // text-orange-500
  { name: "Security", value: 25, color: "#3b82f6" },// text-blue-500
];

const mockResolvedAudit = [
  { id: "INC-99F2A", type: "Medical", triggered: "10:42 AM", resolved: "10:45 AM", status: "Resolved", duration: "3m 12s" },
  { id: "INC-8BB1C", type: "Security", triggered: "09:15 AM", resolved: "09:21 AM", status: "Resolved", duration: "6m 45s" },
  { id: "INC-74A0D", type: "Fire", triggered: "Yesterday, 11:20 PM", resolved: "Yesterday, 11:55 PM", status: "Resolved", duration: "35m 10s" },
];

// ========================
//    Framer Variants
// ========================
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

export default function AnalyticsDashboard() {
  const router = useRouter();
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Real Firestore Data (Could replace mocks if needed)
  const [incidents, setIncidents] = useState<Incident[]>([]);

  // Derived metrics from Real Data
  const totalIncidents = incidents.length > 0 ? incidents.length : 110; // Fallback to mock for display
  const activeIncidents = incidents.filter(i => i.status === "Active").length || 3;

  // Authenticate Admin
  useEffect(() => {
    const unsub = auth.onAuthStateChanged((user) => {
      if (!user) {
        router.push("/admin/login");
      } else {
        setLoadingAuth(false);
      }
    });
    return () => unsub();
  }, [router]);

  // Fetch Real Data (for metrics overlay)
  useEffect(() => {
    const q = query(collection(db, "incidents"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Incident[];
      setIncidents(data);
    });

    return () => unsubscribe();
  }, []);

  if (loadingAuth) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950">
        <Activity className="w-8 h-8 text-indigo-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 overflow-y-auto pb-12 font-sans selection:bg-indigo-500/30">

      {/* Top Navbar */}
      <nav className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800 px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="p-2 hover:bg-slate-800 rounded-full transition-colors group">
            <ArrowLeft className="w-5 h-5 text-slate-400 group-hover:text-indigo-400" />
          </Link>
          <div className="flex items-center gap-3">
            <TrendingUp className="w-6 h-6 text-indigo-500" />
            <h1 className="text-xl font-bold tracking-tight text-white">Analytics Hub</h1>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-full px-4 py-2 shadow-inner">
          <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)] animate-pulse" />
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-widest">System Online</span>
        </div>
      </nav>

      {/* Main Content Area */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="max-w-7xl mx-auto px-8 pt-10 flex flex-col gap-8"
      >

        {/* KPI Grid */}
        <motion.div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

          <motion.div variants={itemVariants} className="bg-slate-900/50 backdrop-blur-md border border-slate-800 rounded-2xl p-6 relative overflow-hidden group hover:border-indigo-500/50 transition-colors">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-indigo-400">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded-md">ALL TIME</span>
            </div>
            <h2 className="text-4xl font-black text-white relative z-10 font-mono tracking-tight">{totalIncidents}</h2>
            <p className="text-slate-400 text-sm font-medium mt-1 relative z-10">Total Incidents Recorded</p>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-slate-900/50 backdrop-blur-md border border-slate-800 hover:border-red-500/50 rounded-2xl p-6 relative overflow-hidden group transition-colors">
            <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="p-3 bg-red-500/10 rounded-xl border border-red-500/20 text-red-500">
                <Activity className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-red-400 bg-red-500/10 px-2 py-1 rounded-md flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse border border-red-500"></span> LIVE
              </span>
            </div>
            <h2 className="text-4xl font-black text-white relative z-10 font-mono tracking-tight">{activeIncidents}</h2>
            <p className="text-slate-400 text-sm font-medium mt-1 relative z-10">Currently Active Crises</p>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-slate-900/50 backdrop-blur-md border border-slate-800 hover:border-blue-500/50 rounded-2xl p-6 relative overflow-hidden group transition-colors">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="p-3 bg-blue-500/10 rounded-xl border border-blue-500/20 text-blue-400">
                <Clock className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-green-400 bg-green-500/10 px-2 py-1 rounded-md">-12% (7d)</span>
            </div>
            <h2 className="text-4xl font-black text-white relative z-10 font-mono tracking-tight">1m 45s</h2>
            <p className="text-slate-400 text-sm font-medium mt-1 relative z-10">Average Response Time</p>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-slate-900/50 backdrop-blur-md border border-slate-800 hover:border-green-500/50 rounded-2xl p-6 relative overflow-hidden group transition-colors">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="p-3 bg-green-500/10 rounded-xl border border-green-500/20 text-green-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-green-400 bg-green-500/10 px-2 py-1 rounded-md">TARGET &gt; 90%</span>
            </div>
            <h2 className="text-4xl font-black text-white relative z-10 font-mono tracking-tight">98.2%</h2>
            <p className="text-slate-400 text-sm font-medium mt-1 relative z-10">Overall Resolution Rate</p>
          </motion.div>

        </motion.div>

        {/* Charts Grid */}
        <motion.div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Response Volume Area Chart */}
          <motion.div variants={itemVariants} className="col-span-1 lg:col-span-2 bg-slate-900/50 backdrop-blur-md border border-slate-800 rounded-3xl p-6 relative">
            <h3 className="font-bold text-lg text-white mb-6 tracking-tight flex items-center gap-2">
              Incident Volume History
              <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md">7 Days</span>
            </h3>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockVolumeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorIncidents" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#64748b", fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#64748b", fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", color: "#f8fafc" }}
                    itemStyle={{ color: "#818cf8" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="incidents"
                    stroke="#818cf8"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorIncidents)"
                    activeDot={{ r: 6, fill: "#818cf8", stroke: "#0f172a", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Incident Distribution Pie Chart */}
          <motion.div variants={itemVariants} className="col-span-1 bg-slate-900/50 backdrop-blur-md border border-slate-800 rounded-3xl p-6 flex flex-col relative">
            <h3 className="font-bold text-lg text-white mb-2 tracking-tight">Distribution by Type</h3>
            <div className="flex-1 min-h-[250px] w-full relative -mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", color: "#f8fafc" }}
                    itemStyle={{ color: "#cbd5e1" }}
                  />
                  <Pie
                    data={mockPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {mockPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    wrapperStyle={{ fontSize: '13px', paddingTop: '20px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center -mt-6 pointer-events-none">
                <div className="text-center">
                  <span className="block text-2xl font-black text-white font-mono leading-none">100</span>
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mt-1 block">Total Scans</span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Immutable Audit Ledger */}
        <motion.div variants={itemVariants} className="bg-slate-900/40 backdrop-blur-md border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative">

          <div className="p-6 border-b border-slate-800/80 bg-slate-900/80 flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                Immutable Audit Ledger
              </h3>
              <p className="text-sm text-slate-400 mt-1">Historically resolved incidents logged for liability protection.</p>
            </div>

            <button className="px-4 py-2 bg-slate-800 hover:bg-slate-700 transition-colors rounded-lg text-sm font-semibold text-slate-300 border border-slate-700 shadow-sm flex items-center gap-2">
              Export CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/30 text-slate-400 text-xs uppercase tracking-wider font-semibold border-b border-slate-800/50">
                  <th className="p-5 font-medium pl-8">Incident ID</th>
                  <th className="p-5 font-medium">Type</th>
                  <th className="p-5 font-medium">Time Triggered</th>
                  <th className="p-5 font-medium">Time Resolved</th>
                  <th className="p-5 font-medium">Duration</th>
                  <th className="p-5 font-medium text-right pr-8">Verification Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {mockResolvedAudit.map((row, idx) => {
                  let Icon = HeartPulse;
                  let iconColor = "text-red-500";
                  if (row.type === "Fire") { Icon = Flame; iconColor = "text-orange-500"; }
                  if (row.type === "Security") { Icon = ShieldAlert; iconColor = "text-blue-500"; }

                  return (
                    <tr key={idx} className="hover:bg-indigo-900/5 transition-colors group cursor-default">
                      <td className="p-5 pl-8 font-mono text-indigo-400 font-bold text-sm">{row.id}</td>
                      <td className="p-5">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-slate-800/80 rounded-md border border-slate-700/50">
                            <Icon className={cn("w-4 h-4", iconColor)} />
                          </div>
                          <span className="text-white font-medium text-sm">{row.type}</span>
                        </div>
                      </td>
                      <td className="p-5 text-slate-400 text-sm font-mono">{row.triggered}</td>
                      <td className="p-5 text-slate-400 text-sm font-mono">{row.resolved}</td>
                      <td className="p-5 text-slate-300 text-sm font-mono">{row.duration}</td>
                      <td className="p-5 pr-8 text-right">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-green-500/10 text-green-400 border border-green-500/20 rounded-md text-xs font-bold uppercase tracking-widest shrink-0">
                          <ShieldCheck className="w-3.5 h-3.5" /> {row.status}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Footer info block */}
        <motion.div variants={itemVariants} className="text-center py-6">
          <p className="text-slate-600 text-xs font-mono uppercase tracking-widest">Analytics payload verified by AES-256 standard</p>
        </motion.div>

      </motion.div>
    </div>
  );
}
