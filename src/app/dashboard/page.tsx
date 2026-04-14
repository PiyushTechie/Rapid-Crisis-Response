"use client";

import { useEffect, useState } from "react";
import Map, { Marker, NavigationControl } from "react-map-gl/mapbox";
import "mapbox-gl/dist/mapbox-gl.css";
import { motion, AnimatePresence } from "framer-motion";
import { auth, db } from "@/lib/firebase";
import { collection, onSnapshot, query, orderBy, doc, updateDoc } from "firebase/firestore";
import type { Incident, EmergencyType } from "@/lib/types";
import { AlertTriangle, Clock, Flame, ShieldAlert, HeartPulse, ShieldCheck, Siren, BrainCircuit, X, Activity, RadioTower, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_API_TOKEN;
const mapStyle = "mapbox://styles/mapbox/satellite-streets-v12";

const iconMap: Record<EmergencyType, any> = {
  Medical: HeartPulse,
  Fire: Flame,
  Security: ShieldAlert,
};

const colorMap: Record<EmergencyType, string> = {
  Medical: "text-red-500 bg-red-500/10 border-red-500/20",
  Fire: "text-orange-500 bg-orange-500/10 border-orange-500/20",
  Security: "text-blue-500 bg-blue-500/10 border-blue-500/20",
};

export default function CommandCenter() {
  const router = useRouter();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  // Native Streaming State
  const [completion, setCompletion] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  const [viewState, setViewState] = useState({
    longitude: -74.0060,
    latitude: 40.7128,
    zoom: 12
  });

  // Auth Guard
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

  useEffect(() => {
    const q = query(collection(db, "incidents"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Incident[];
      setIncidents(data);

      const firstActive = data.find(i => i.status === "Active");
      if (firstActive && firstActive.location && !selectedIncident) {
        setViewState(v => ({
          ...v,
          longitude: firstActive.location.lng,
          latitude: firstActive.location.lat,
          zoom: 16
        }));
      }
    });

    return () => unsubscribe();
  }, [selectedIncident]);

  const updateStatus = async (id: string, newStatus: Incident["status"]) => {
    try {
      await updateDoc(doc(db, "incidents", id), {
        status: newStatus
      });
      if (selectedIncident && selectedIncident.id === id) {
        setSelectedIncident(prev => prev ? { ...prev, status: newStatus } : null);
      }
    } catch (e) {
      console.error("Error updating status", e);
    }
  };

  // THE FIX: Bulletproof Native Stream Reader
  const generatePlan = async () => {
    if (!selectedIncident) return;

    setCompletion("");
    setAiLoading(true);

    // Create an abort controller so we can kill the stream if the panel closes
    const controller = new AbortController();
    setAbortController(controller);

    try {
      const response = await fetch('/api/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emergencyType: selectedIncident.type,
          location: selectedIncident.location,
          timestamp: selectedIncident.createdAt ? new Date(selectedIncident.createdAt.toDate?.() || Date.now()).toISOString() : new Date().toISOString(),
          id: selectedIncident.id
        }),
        signal: controller.signal // Attach the abort signal
      });

      if (!response.ok) throw new Error("Failed to fetch plan");

      // Read the raw text stream chunk by chunk
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) return;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        setCompletion((prev) => prev + chunk); // This creates the typing effect
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log('Stream deliberately aborted by user.');
      } else {
        console.error("Generation Error:", error);
        setCompletion("Error: Could not generate plan. Please check API connection.");
      }
    } finally {
      setAiLoading(false);
      setAbortController(null);
    }
  };

  const handleClosePanel = () => {
    if (abortController) abortController.abort(); // Kills the stream instantly
    setSelectedIncident(null);
  };

  const executeActionPlan = async () => {
    if (!selectedIncident?.id) return;
    setIsBroadcasting(true);

    setTimeout(() => {
      updateStatus(selectedIncident.id!, "Dispatched");
      setIsBroadcasting(false);
      alert("🚨 TACTICAL PLAN EXECUTED: PA Script broadcasted to hotel comms and responders dispatched.");
    }, 1500);
  };

  if (loadingAuth) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950">
        <Activity className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-slate-950 text-slate-200 overflow-hidden">
      {/* Sidebar / Event Feed */}
      <div className="w-96 flex flex-col border-r border-slate-800 bg-slate-900/50 backdrop-blur-xl z-20 relative shadow-2xl">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-indigo-400" />
            <h1 className="text-xl font-bold tracking-tight">Command Center</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/admin/analytics" className="p-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 rounded-lg border border-indigo-500/20 transition-colors" title="View Analytics">
               <TrendingUp className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2 text-xs font-semibold bg-red-500/10 text-red-400 px-3 py-1 rounded-full border border-red-500/20">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              LIVE
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          <AnimatePresence>
            {incidents.map((incident) => {
              const Icon = iconMap[incident.type];
              const isActive = incident.status === "Active";
              const isSelected = selectedIncident?.id === incident.id;

              return (
                <motion.div
                  key={incident.id}
                  initial={{ opacity: 0, x: -20, height: 0 }}
                  animate={{ opacity: 1, x: 0, height: "auto" }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  onClick={() => {
                    setSelectedIncident(incident);
                    setCompletion("");
                    setAiLoading(false);
                    if (abortController) abortController.abort(); // Cancel any running generation
                    setViewState(v => ({
                      ...v,
                      longitude: incident.location.lng,
                      latitude: incident.location.lat,
                      zoom: 17
                    }));
                  }}
                  className={cn(
                    "p-4 rounded-xl border relative overflow-hidden transition-all cursor-pointer hover:shadow-lg",
                    isActive ? colorMap[incident.type] : "bg-slate-800/40 border-slate-700/50 text-slate-400",
                    isSelected ? "ring-2 ring-indigo-500 ring-offset-2 ring-offset-slate-900" : ""
                  )}
                >
                  {isActive && (
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-[150%] animate-[shimmer_2s_infinite]" />
                  )}

                  <div className="flex justify-between items-start mb-3 relative">
                    <div className="flex items-center gap-2">
                      <Icon className="w-5 h-5" />
                      <span className="font-bold">{incident.type} Emergency</span>
                    </div>
                    <span className={cn(
                      "text-xs px-2 py-1 rounded-md font-medium border",
                      isActive ? "bg-red-500/20 border-red-500/30 text-red-300" :
                        incident.status === "Acknowledged" ? "bg-yellow-500/20 border-yellow-500/30 text-yellow-300" :
                          "bg-green-500/20 border-green-500/30 text-green-300"
                    )}>
                      {incident.status}
                    </span>
                  </div>

                  <div className="space-y-2 mb-4 text-sm relative">
                    <div className="flex items-center gap-2 opacity-80">
                      <Clock className="w-4 h-4" />
                      <span>{incident.createdAt ? new Date(incident.createdAt.toDate?.() || Date.now()).toLocaleTimeString() : "Just now"}</span>
                    </div>
                    <div className="flex items-center gap-2 opacity-80">
                      <AlertTriangle className="w-4 h-4" />
                      <span>{incident.userId}</span>
                    </div>
                  </div>

                  {isActive && incident.id && (
                    <div className="flex gap-2 relative">
                      <button
                        onClick={(e) => { e.stopPropagation(); updateStatus(incident.id!, "Acknowledged"); }}
                        className="flex-1 py-2 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-300 font-medium rounded-lg transition-colors border border-yellow-500/20"
                      >
                        Acknowledge
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); updateStatus(incident.id!, "Dispatched"); }}
                        className="flex-1 py-2 flex items-center justify-center gap-2 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 font-medium rounded-lg transition-colors border border-indigo-500/20"
                      >
                        <Siren className="w-4 h-4" /> Dispatch
                      </button>
                    </div>
                  )}
                  {incident.status === "Acknowledged" && incident.id && (
                    <button
                      onClick={(e) => { e.stopPropagation(); updateStatus(incident.id!, "Dispatched"); }}
                      className="w-full py-2 flex items-center justify-center gap-2 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 font-medium rounded-lg transition-colors border border-indigo-500/20"
                    >
                      <Siren className="w-4 h-4" /> Dispatch Responders
                    </button>
                  )}
                  {incident.status === "Dispatched" && incident.id && (
                    <button
                      onClick={(e) => { e.stopPropagation(); updateStatus(incident.id!, "Resolved"); }}
                      className="w-full py-2 bg-green-500/20 hover:bg-green-500/30 text-green-300 font-medium rounded-lg transition-colors border border-green-500/20"
                    >
                      Mark Resolved
                    </button>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
          {incidents.length === 0 && (
            <div className="text-center p-8 text-slate-500">
              <ShieldCheck className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>No active incidents.</p>
            </div>
          )}
        </div>
      </div>

      {/* Main Map View */}
      <div className="flex-1 relative bg-slate-900 flex items-center justify-center overflow-hidden">
        {MAPBOX_TOKEN ? (
          <Map
            {...viewState}
            onMove={evt => setViewState(evt.viewState)}
            mapStyle={mapStyle}
            mapboxAccessToken={MAPBOX_TOKEN}
            style={{ width: '100%', height: '100%' }}
          >
            <NavigationControl position="bottom-left" />

            {incidents.map((incident) => {
              if (!incident.location) return null;
              const isActive = incident.status === "Active";
              return (
                <Marker
                  key={incident.id}
                  longitude={incident.location.lng}
                  latitude={incident.location.lat}
                  anchor="bottom"
                >
                  <div className={cn(
                    "flex flex-col items-center cursor-pointer transition-transform hover:scale-110",
                    isActive ? "animate-bounce" : ""
                  )}>
                    <div className={cn(
                      "p-2 rounded-full backdrop-blur-md border shadow-2xl relative",
                      isActive ? "bg-red-500/80 border-red-400 text-white" : "bg-slate-800/80 border-slate-600 text-slate-300"
                    )}>
                      {isActive && <span className="absolute inset-[-4px] rounded-full border border-red-500 animate-ping"></span>}
                      {incident.type === "Medical" && <HeartPulse className="w-5 h-5" />}
                      {incident.type === "Fire" && <Flame className="w-5 h-5" />}
                      {incident.type === "Security" && <ShieldAlert className="w-5 h-5" />}
                    </div>
                  </div>
                </Marker>
              );
            })}
          </Map>
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-500 space-y-4">
            <p className="text-xl font-medium text-slate-400">Mapbox Token Missing</p>
            <p>Please add NEXT_PUBLIC_MAPBOX_API_TOKEN to .env.local to see the live map.</p>
          </div>
        )}

        {/* AI Tactical Plan Overwatch Panel */}
        <AnimatePresence>
          {selectedIncident && (
            <motion.div
              initial={{ opacity: 0, x: 400 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 400 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute right-6 top-6 bottom-6 w-[450px] bg-slate-900/90 backdrop-blur-2xl border border-slate-700/60 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-200"
            >
              <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-800/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500/20 rounded-lg border border-indigo-500/30">
                    <BrainCircuit className="w-5 h-5 text-indigo-400" />
                  </div>
                  <h2 className="font-bold text-lg text-white">AI Response Matrix</h2>
                </div>
                <button onClick={handleClosePanel} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 custom-scrollbar">
                <div className="bg-slate-950/50 rounded-xl p-4 border border-slate-800">
                  <p className="text-sm text-slate-400 mb-1">Target Incident</p>
                  <p className="font-semibold text-white">{selectedIncident.type} Emergency</p>
                  <p className="text-xs text-slate-500 mt-1">ID: {selectedIncident.id}</p>
                </div>

                {!completion && !aiLoading && (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={generatePlan}
                    className="w-full py-4 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold rounded-2xl shadow-[0_0_30px_rgba(79,70,229,0.3)] border border-indigo-400/30 flex items-center justify-center gap-3 transition-all"
                  >
                    <BrainCircuit className="w-5 h-5" />
                    Generate Tactical Plan
                  </motion.button>
                )}

                {aiLoading && !completion && (
                  <div className="flex flex-col items-center justify-center py-12 text-indigo-400 gap-4">
                    <BrainCircuit className="w-8 h-8 animate-pulse" />
                    <p className="text-sm font-medium animate-pulse">Groq Llama 3.3 synthesizing plan...</p>
                  </div>
                )}

                {/* This block renders the text chunk by chunk as it arrives */}
                {(completion || aiLoading) && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="prose prose-invert prose-indigo prose-sm max-w-none flex flex-col h-full"
                  >
                    <div className="flex-1 space-y-4 [&>h3]:text-indigo-300 [&>h3]:border-b [&>h3]:border-slate-800 [&>h3]:pb-2 [&>h3]:mt-6">
                      <ReactMarkdown>{completion}</ReactMarkdown>
                      {aiLoading && <span className="inline-block w-2 h-4 bg-indigo-500 animate-pulse ml-1" />}
                    </div>

                    {!aiLoading && completion && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="mt-8 pt-4 border-t border-slate-800 pb-2"
                      >
                        <button
                          onClick={executeActionPlan}
                          disabled={isBroadcasting || selectedIncident.status === "Resolved"}
                          className="w-full py-3 bg-red-600 hover:bg-red-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(220,38,38,0.2)] border border-red-500/50 flex items-center justify-center gap-2 transition-all"
                        >
                          {isBroadcasting ? (
                            <Activity className="w-5 h-5 animate-spin" />
                          ) : (
                            <RadioTower className="w-5 h-5" />
                          )}
                          {isBroadcasting ? "Transmitting..." : "Broadcast PA & Dispatch"}
                        </button>
                      </motion.div>
                    )}
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}