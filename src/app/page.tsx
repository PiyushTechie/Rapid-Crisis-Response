import Link from "next/link";
import { AlertTriangle, ShieldCheck } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-50 p-6">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl flex flex-col gap-8 text-center">
        <div>
          <h1 className="text-3xl font-bold mb-2">Rapid Crisis Response</h1>
          <p className="text-slate-400">Select your operations module</p>
        </div>

        <div className="flex flex-col gap-4">
          <Link 
            href="/guest" 
            className="flex items-center justify-center gap-3 w-full py-4 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl transition-all shadow-lg shadow-red-900/50"
          >
            <AlertTriangle className="w-5 h-5" />
            Guest Interface (Trigger)
          </Link>
          
          <Link 
            href="/dashboard" 
            className="flex items-center justify-center gap-3 w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-all shadow-lg shadow-blue-900/50"
          >
            <ShieldCheck className="w-5 h-5" />
            Command Center
          </Link>
        </div>
      </div>
    </div>
  );
}
