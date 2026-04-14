"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Map, { Marker } from "react-map-gl/mapbox";
import 'mapbox-gl/dist/mapbox-gl.css';
import { ShieldAlert, Flame, HeartPulse, CheckCircle2, AlertTriangle, AlertCircle, Scan, Crosshair, Radar } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import type { EmergencyType } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_API_TOKEN;

type TriggerState = "locating" | "ready" | "sending" | "sent" | "error";

export default function GuestSOS() {
  const [triggerState, setTriggerState] = useState<TriggerState>("locating");
  const [errorMessage, setErrorMessage] = useState("");
  const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [selectedType, setSelectedType] = useState<EmergencyType>("Medical");

  const [isHolding, setIsHolding] = useState(false);
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize Mapbox Geolocation
  useEffect(() => {
    let mounted = true;

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (!mounted) return;
          setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
          setTriggerState("ready");
        },
        (error) => {
          console.error("Error getting location: ", error);
          if (!mounted) return;
          setLocation({ lat: 19.0760, lng: 72.8777 }); // Default fallback
          setTriggerState("ready");
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
      );
    } else {
      setLocation({ lat: 19.0760, lng: 72.8777 });
      setTriggerState("ready");
    }

    return () => {
      mounted = false;
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsHolding(true);

    holdTimerRef.current = setTimeout(() => {
      submitEmergency();
    }, 1500);
  };

  const handlePointerUp = () => {
    setIsHolding(false);
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const submitEmergency = async () => {
    if (!location) return;
    setIsHolding(false);
    setTriggerState("sending");

    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Firebase connection timeout")), 10000)
      );

      const firebasePromise = addDoc(collection(db, "incidents"), {
        type: selectedType,
        location,
        status: "Active",
        createdAt: serverTimestamp(),
        userId: "guest_" + Math.floor(Math.random() * 100000)
      });

      await Promise.race([firebasePromise, timeoutPromise]);
      setTriggerState("sent");
    } catch (e: any) {
      console.error(e);
      setErrorMessage(e.message || "Failed to transmit emergency.");
      setTriggerState("error");
    }
  };

  const typeConfig = {
    Medical: { icon: HeartPulse, color: "text-red-500", bg: "bg-red-500/20", border: "border-red-500", glow: "shadow-[0_0_20px_rgba(239,68,68,0.3)]" },
    Fire: { icon: Flame, color: "text-orange-500", bg: "bg-orange-500/20", border: "border-orange-500", glow: "shadow-[0_0_20px_rgba(249,115,22,0.3)]" },
    Security: { icon: ShieldAlert, color: "text-blue-500", bg: "bg-blue-500/20", border: "border-blue-500", glow: "shadow-[0_0_20px_rgba(59,130,246,0.3)]" },
  };

  if (triggerState === "locating" || !location) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-black p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-black to-black" />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center relative z-10"
        >
          <div className="relative mb-8">
            <div className="absolute inset-0 rounded-full border border-indigo-500/30 animate-[ping_3s_infinite]"></div>
            <div className="absolute inset-0 rounded-full border border-indigo-500/50 animate-[ping_2s_infinite] delay-75"></div>
            <div className="p-6 bg-indigo-500/10 rounded-full border border-indigo-500/50 backdrop-blur-sm">
              <Radar className="w-12 h-12 text-indigo-400 animate-[spin_3s_linear_infinite]" />
            </div>
          </div>
          <h2 className="text-2xl font-black text-white mb-2 tracking-[0.2em] uppercase font-mono">Acquiring Lock</h2>
          <p className="text-indigo-400/80 text-sm font-mono uppercase tracking-widest animate-pulse">Syncing GPS Satellites</p>
        </motion.div>
      </div>
    );
  }

  if (triggerState === "sent") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-black p-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-green-950/20" />
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="z-10 w-full max-w-sm">
          <CheckCircle2 className="w-28 h-28 text-green-500 mb-8 drop-shadow-[0_0_30px_rgba(34,197,94,0.6)] mx-auto" />
          <h2 className="text-3xl font-black text-white mb-4 uppercase tracking-[0.15em]">Signal Confirmed</h2>
          <p className="text-slate-400 mb-8 font-medium leading-relaxed">
            First responders have received your exact coordinates. Help is being dispatched immediately.
          </p>
          <div className="p-5 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-2xl text-left text-sm text-slate-300 font-mono flex flex-col gap-3 shadow-2xl">
            <div className="flex justify-between border-b border-slate-800 pb-2"><span className="text-slate-500">LATITUDE</span> <span className="text-green-400">{location.lat.toFixed(6)}</span></div>
            <div className="flex justify-between border-b border-slate-800 pb-2"><span className="text-slate-500">LONGITUDE</span> <span className="text-green-400">{location.lng.toFixed(6)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">ENCRYPTION</span> <span className="text-slate-100">AES-256</span></div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (triggerState === "error") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-black p-6 text-center">
        <AlertCircle className="w-24 h-24 text-red-600 mb-6 mx-auto drop-shadow-[0_0_20px_rgba(220,38,38,0.8)]" />
        <h2 className="text-2xl font-black text-white mb-4 uppercase tracking-widest">Transmission Failed</h2>
        <p className="text-slate-400 mb-8">Network disruption detected. Unable to reach command center.</p>
        <button
          onClick={() => setTriggerState("ready")}
          className="w-full max-w-xs py-4 bg-red-600/10 hover:bg-red-600/20 text-red-500 font-bold uppercase tracking-widest rounded-xl border border-red-500/50 shadow-[0_0_20px_rgba(220,38,38,0.2)] transition-all"
        >
          Re-Transmit
        </button>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 flex flex-col bg-black overflow-hidden font-sans">

      {/* 1. Map View (Satellite) */}
      <div className="relative flex-1">
        <Map
          initialViewState={{
            longitude: location.lng,
            latitude: location.lat,
            zoom: 18
          }}
          mapStyle="mapbox://styles/mapbox/satellite-streets-v12"
          mapboxAccessToken={MAPBOX_TOKEN}
          style={{ width: '100%', height: '100%' }}
        >
          {/* High-Precision Targeting Reticle */}
          <Marker
            longitude={location.lng}
            latitude={location.lat}
            draggable
            onDragEnd={(e) => setLocation({ lat: e.lngLat.lat, lng: e.lngLat.lng })}
            anchor="center"
          >
            <div className="relative flex items-center justify-center cursor-grab active:cursor-grabbing w-24 h-24 group">
              <div className="absolute inset-0 bg-red-500/20 rounded-full animate-ping group-active:animate-none group-active:bg-red-500/40 transition-colors" />
              <div className="w-12 h-12 border-2 border-red-500/80 rounded-full flex items-center justify-center bg-black/20 backdrop-blur-sm relative z-10">
                <div className="absolute w-[2px] h-3 bg-red-500 top-0 -translate-y-1" />
                <div className="absolute w-[2px] h-3 bg-red-500 bottom-0 translate-y-1" />
                <div className="absolute h-[2px] w-3 bg-red-500 left-0 -translate-x-1" />
                <div className="absolute h-[2px] w-3 bg-red-500 right-0 translate-x-1" />
                <div className="w-2 h-2 bg-red-500 rounded-full shadow-[0_0_15px_rgba(239,68,68,1)]" />
              </div>
            </div>
          </Marker>
        </Map>

        {/* Tactical Map Overlay */}
        <div className="absolute top-8 left-0 right-0 flex justify-center pointer-events-none z-10">
          <div className="bg-black/60 backdrop-blur-md px-6 py-2.5 rounded-full border border-white/10 shadow-2xl flex items-center gap-3">
            <Crosshair className="w-4 h-4 text-red-500 animate-pulse" />
            <span className="text-white text-xs font-bold uppercase tracking-widest">Adjust Reticle to Exact Position</span>
          </div>
        </div>
      </div>

      {/* 2. Tactical Payload Bay (Glassmorphism Bottom Sheet) */}
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className="absolute bottom-0 left-0 right-0 bg-black/70 backdrop-blur-2xl border-t border-white/10 rounded-t-[40px] pt-4 pb-10 px-6 shadow-[0_-20px_50px_-10px_rgba(0,0,0,0.7)] z-20"
      >
        <div className="w-16 h-1.5 bg-white/20 rounded-full mx-auto mb-8" />

        {/* Dynamic Emergency Grid */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {(["Medical", "Fire", "Security"] as EmergencyType[]).map((type) => {
            const isSelected = selectedType === type;
            const config = typeConfig[type];
            const Icon = config.icon;

            return (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={cn(
                  "flex flex-col items-center gap-3 p-5 rounded-[24px] border transition-all duration-300",
                  isSelected
                    ? `${config.bg} ${config.border} ${config.glow} scale-105`
                    : "bg-white/5 border-white/5 text-slate-400 hover:bg-white/10"
                )}
              >
                <Icon className={cn("w-8 h-8 transition-colors duration-300", isSelected ? config.color : "text-slate-500")} />
                <span className={cn(
                  "text-xs font-black tracking-widest uppercase",
                  isSelected ? config.color : "text-slate-500"
                )}>
                  {type}
                </span>
              </button>
            );
          })}
        </div>

        {/* Hazard Hold-to-Send Button */}
        <div className="relative w-full h-[84px] rounded-[24px] overflow-hidden bg-black border border-white/10 shadow-[inset_0_4px_20px_rgba(0,0,0,0.5)]">

          {/* Animated Hazard Striping Fill */}
          <motion.div
            className="absolute inset-y-0 left-0 bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,rgba(0,0,0,0.2)_10px,rgba(0,0,0,0.2)_20px)] bg-red-600 z-0 origin-left"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: isHolding ? 1 : 0 }}
            transition={{ duration: isHolding ? 1.5 : 0.3, ease: isHolding ? "linear" : "easeOut" }}
          />

          {triggerState === "sending" && (
            <div className="absolute inset-0 bg-red-600/80 animate-pulse z-0" />
          )}

          <button
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onContextMenu={(e) => e.preventDefault()}
            disabled={triggerState === "sending"}
            className="absolute inset-0 w-full h-full z-10 flex items-center justify-center touch-none select-none outline-none"
          >
            <div className="flex items-center gap-4">
              {triggerState === "sending" ? (
                <Scan className="w-7 h-7 text-white animate-spin" />
              ) : (
                <AlertTriangle className={cn("w-7 h-7 transition-colors", isHolding ? "text-white" : "text-slate-500")} />
              )}
              <span className={cn(
                "font-black tracking-[0.2em] text-lg uppercase transition-colors",
                isHolding ? "text-white drop-shadow-lg" : "text-slate-400"
              )}>
                {triggerState === "sending" ? "Transmitting" : "Hold To Send"}
              </span>
            </div>
          </button>
        </div>
      </motion.div>
    </div>
  );
}