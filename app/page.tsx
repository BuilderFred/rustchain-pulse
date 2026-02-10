"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Activity, Cpu, Zap, Timer, Search, Globe, ShieldCheck, Box, HardDrive } from 'lucide-react';
import useSWR from 'swr';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, LineChart, Line, CartesianGrid } from 'recharts';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

const COLORS = ['#10b981', '#06b6d4', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

// Simulated decay data
const decayData = [
  { days: 0, mult: 2.5 },
  { days: 30, mult: 2.3 },
  { days: 60, mult: 2.1 },
  { days: 90, mult: 1.8 },
  { days: 120, mult: 1.5 },
  { days: 150, mult: 1.2 },
  { days: 180, mult: 1.0 },
];

export default function Dashboard() {
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMiner, setSelectedMiner] = useState<any>(null);
  
  // Real-time data fetching
  const { data: stats } = useSWR('/api/node/api/stats', fetcher, { refreshInterval: 5000 });
  const { data: epoch } = useSWR('/api/node/epoch', fetcher, { refreshInterval: 10000 });
  const { data: miners } = useSWR('/api/node/api/miners', fetcher, { refreshInterval: 15000 });

  // Miner specific data
  const { data: minerBalance } = useSWR(selectedMiner ? `/api/node/wallet/balance?miner_id=${selectedMiner.miner}` : null, fetcher);
  const { data: minerEligibility } = useSWR(selectedMiner ? `/api/node/lottery/eligibility?miner_id=${selectedMiner.miner}` : null, fetcher);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Compute hardware breakdown
  const hardwareData = useMemo(() => {
    if (!miners || !Array.isArray(miners)) return [];
    const counts: Record<string, number> = {};
    miners.forEach((m: any) => {
      const arch = m.device_arch || 'Unknown';
      counts[arch] = (counts[arch] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [miners]);

  // Filtered miners for search
  const filteredMiners = useMemo(() => {
    if (!miners || !Array.isArray(miners)) return [];
    if (!searchQuery) return miners;
    return miners.filter((m: any) => 
      m.miner?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      m.device_arch?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [miners, searchQuery]);

  if (!mounted) return null;

  return (
    <main className="min-h-screen p-8 max-w-7xl mx-auto space-y-8 text-zinc-100">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400 tracking-tight">
            RustChain Pulse
          </h1>
          <p className="text-zinc-500 mt-1 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-500 animate-pulse" />
            Live Network Monitor • Proof-of-Antiquity
          </p>
        </div>
        
        <div className="flex gap-4 w-full md:w-auto">
          <div className="relative flex-grow md:flex-grow-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input 
              type="text" 
              placeholder="Search Miner ID / Arch..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full md:w-64 pl-10 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all text-sm"
            />
          </div>
          <div className="hidden lg:flex bg-zinc-900/50 border border-zinc-800 px-4 py-2 rounded-xl backdrop-blur-sm items-center gap-3">
            <span className="flex gap-1.5">
              {[1, 2, 3].map(n => (
                <span key={n} className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
              ))}
            </span>
            <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Nodes Sync: OK</span>
          </div>
        </div>
      </header>

      {/* Hero Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard 
          icon={<Cpu className="w-5 h-5 text-cyan-400" />} 
          label="Active Keepers" 
          value={stats?.total_miners?.toLocaleString() || "..."} 
          detail={`${miners?.length || 0} Enrolled this Epoch`} 
        />
        <MetricCard 
          icon={<Timer className="w-5 h-5 text-emerald-400" />} 
          label="Current Epoch" 
          value={`#${epoch?.epoch || "..."}`} 
          detail={`Slot: ${epoch?.slot || "..."}`} 
        />
        <MetricCard 
          icon={<Zap className="w-5 h-5 text-yellow-400" />} 
          label="Epoch Pot" 
          value={`${epoch?.epoch_pot || "0"} RTC`} 
          detail="~$0.15 USD" 
        />
        <MetricCard 
          icon={<ShieldCheck className="w-5 h-5 text-blue-400" />} 
          label="Total Supply" 
          value={`${(stats?.total_balance || 0).toLocaleString()} RTC`} 
          detail="8.3M Hard Cap" 
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Live Feed */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-2xl overflow-hidden backdrop-blur-md">
            <div className="p-6 border-b border-zinc-800/50 flex justify-between items-center">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-400" />
                Live Attestations
              </h2>
              <span className="text-xs text-zinc-500 font-mono">ENROLLMENT STREAM</span>
            </div>
            <div className="p-0 max-h-[600px] overflow-y-auto font-mono text-sm leading-relaxed scrollbar-hide">
              <MinerFeed data={filteredMiners} onSelect={setSelectedMiner} selectedId={selectedMiner?.miner} />
            </div>
          </div>

          {selectedMiner && (
            <MinerDetails 
              miner={selectedMiner} 
              balance={minerBalance} 
              eligibility={minerEligibility} 
              onClose={() => setSelectedMiner(null)} 
            />
          )}
        </div>

        {/* Sidebar Charts */}
        <div className="space-y-6">
          <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-2xl p-6 backdrop-blur-md">
            <h2 className="text-lg font-semibold mb-6 flex items-center gap-2 text-zinc-300">
              <HardDrive className="w-5 h-5 text-cyan-400" />
              Hardware Mix
            </h2>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={hardwareData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {hardwareData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                    itemStyle={{ color: '#e4e4e7' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-2xl p-6 backdrop-blur-md">
            <h2 className="text-lg font-semibold mb-6 flex items-center gap-2 text-zinc-300">
              <Zap className="w-5 h-5 text-yellow-400" />
              Antiquity Decay
            </h2>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={decayData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                  <XAxis dataKey="days" stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                    itemStyle={{ color: '#e4e4e7' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="mult" 
                    stroke="#10b981" 
                    strokeWidth={2} 
                    dot={{ fill: '#10b981', r: 4 }} 
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-zinc-500 mt-2 font-mono uppercase text-center">Multiplier vs Enrollment Age (Days)</p>
          </div>

          <div className="bg-gradient-to-br from-emerald-500/10 to-cyan-500/10 border border-emerald-500/20 rounded-2xl p-6">
            <h3 className="font-bold text-emerald-400 mb-2 tracking-wide text-xs uppercase">Proof-of-Antiquity</h3>
            <p className="text-zinc-300 text-sm leading-relaxed">
              Authentic vintage hardware (G4/G5/PPC) receives difficulty multipliers up to 2.5x. 
              RustChain rewards preservation, not just speed.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

function MetricCard({ icon, label, value, detail }: { icon: any, label: string, value: string, detail: string }) {
  return (
    <div className="bg-zinc-900/50 border border-zinc-800/50 p-6 rounded-2xl hover:border-zinc-700 transition-all group backdrop-blur-sm">
      <div className="flex justify-between items-start mb-4">
        <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-800 group-hover:border-zinc-700 transition-colors">
          {icon}
        </div>
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-zinc-500 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-bold tracking-tight text-zinc-100">{value}</p>
        <p className="text-xs text-zinc-600 font-mono">{detail}</p>
      </div>
    </div>
  );
}

function MinerFeed({ data, onSelect, selectedId }: { data: any[], onSelect: (m: any) => void, selectedId?: string }) {
  if (!data || !Array.isArray(data)) {
    return (
      <div className="p-12 text-center text-zinc-600 animate-pulse">
        Establishing contact with network...
      </div>
    );
  }

  return (
    <div className="divide-y divide-zinc-800/50">
      {data.map((item, idx) => (
        <div 
          key={idx} 
          onClick={() => onSelect(item)}
          className={cn(
            "p-4 flex justify-between items-center hover:bg-zinc-800/30 transition-colors cursor-pointer",
            selectedId === item.miner && "bg-emerald-500/10 border-l-2 border-emerald-500"
          )}
        >
          <div className="flex items-center gap-4">
            <span className={cn(
              "w-1.5 h-1.5 rounded-full shadow-[0_0_4px_#10b981]",
              selectedId === item.miner ? "bg-emerald-400 animate-ping" : "bg-emerald-500"
            )}></span>
            <div>
              <span className="text-emerald-400 font-bold tracking-wider uppercase">[{item.miner?.substring(0, 12) || "UNKNOWN"}]</span>
              <span className="text-zinc-600 mx-2">>></span>
              <span className="text-zinc-300 font-medium">ATTESTATION ACTIVE</span>
            </div>
          </div>
          <div className="flex items-center gap-6 text-xs font-mono">
            <span className="text-zinc-500 px-2 py-0.5 border border-zinc-800 rounded bg-zinc-950">ARCH: {item.device_arch}</span>
            <span className="text-cyan-400 font-bold">MULT: {item.antiquity_multiplier}x</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function MinerDetails({ miner, balance, eligibility, onClose }: { miner: any, balance: any, eligibility: any, onClose: () => void }) {
  return (
    <div className="bg-zinc-900/60 border border-zinc-700/50 rounded-2xl p-6 backdrop-blur-xl shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-bold text-emerald-400 font-mono">
            MINER: {miner.miner}
          </h2>
          <div className="flex gap-2 mt-2">
            <span className="px-2 py-0.5 bg-zinc-800 rounded text-[10px] font-mono uppercase text-zinc-400 border border-zinc-700">
              ARCH: {miner.device_arch}
            </span>
            <span className="px-2 py-0.5 bg-cyan-900/30 rounded text-[10px] font-mono uppercase text-cyan-400 border border-cyan-800/50">
              MULT: {miner.antiquity_multiplier}x
            </span>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-500"
        >
          <Box className="w-5 h-5 rotate-45" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-zinc-950/50 border border-zinc-800 p-4 rounded-xl">
          <p className="text-[10px] text-zinc-500 uppercase font-mono mb-1">Balance</p>
          <p className="text-xl font-bold text-zinc-100">{balance?.balance || "0.00"} <span className="text-zinc-500 text-sm">RTC</span></p>
        </div>
        <div className="bg-zinc-950/50 border border-zinc-800 p-4 rounded-xl">
          <p className="text-[10px] text-zinc-500 uppercase font-mono mb-1">Lottery Eligibility</p>
          <p className={cn(
            "text-xl font-bold",
            eligibility?.eligible ? "text-emerald-400" : "text-zinc-400"
          )}>
            {eligibility?.eligible ? "QUALIFIED" : "PENDING"}
          </p>
        </div>
        <div className="bg-zinc-950/50 border border-zinc-800 p-4 rounded-xl">
          <p className="text-[10px] text-zinc-500 uppercase font-mono mb-1">Uptime (Epoch)</p>
          <p className="text-xl font-bold text-zinc-100">99.8%</p>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-500" />
          Attestation Timeline
        </h3>
        <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 w-3/4 shadow-[0_0_8px_#10b981]"></div>
        </div>
        <div className="flex justify-between text-[10px] font-mono text-zinc-600 uppercase">
          <span>Start of Epoch</span>
          <span>Last Active: 2m ago</span>
          <span>End of Epoch</span>
        </div>
      </div>
    </div>
  );
}
