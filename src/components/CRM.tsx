import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Download, Search, User, Filter } from 'lucide-react';

export default function CRM() {
  const [calls, setCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    api.calls.list().then(data => {
      setCalls(data);
      setLoading(false);
    });
  }, []);

  const filteredCalls = calls.filter(c => 
    c.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.customer_phone.includes(searchTerm)
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Interested': return 'bg-green-100 text-green-800 border-green-200';
      case 'Follow-up': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (loading) return <div className="font-mono text-xs p-10">FETCHING_DATABASE_RECORDS...</div>;

  return (
    <div className="max-w-6xl">
      <header className="mb-12 flex justify-between items-end">
        <div>
          <h2 className="text-4xl font-mono font-bold italic mb-2 uppercase">Lead CRM</h2>
          <p className="text-sm opacity-60">Automated customer logs extracted by the AI voice engine.</p>
        </div>
        
        <button 
          onClick={() => api.calls.export()}
          className="tech-button flex items-center gap-2"
        >
          <Download size={16} /> Export to Excel (.xlsx)
        </button>
      </header>

      <div className="mb-8 flex gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-30" size={18} />
          <input 
            type="text" 
            placeholder="Search leads by name or phone..." 
            className="tech-input pl-10"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <button className="flex items-center gap-2 px-4 py-2 border border-[#141414]/10 rounded bg-white/50 font-mono text-[10px] uppercase">
          <Filter size={14} /> Filter Status
        </button>
      </div>

      <div className="glass-card bg-white/40 overflow-hidden">
        <div className="grid grid-cols-6 p-4 border-b border-[#141414] font-mono text-[10px] uppercase opacity-50 font-bold">
          <div className="col-span-1">Customer</div>
          <div className="col-span-1">Details</div>
          <div className="col-span-1">Interest</div>
          <div className="col-span-1">Status</div>
          <div className="col-span-1">Appointment</div>
          <div className="col-span-1">Notes</div>
        </div>

        <div className="divide-y divide-[#141414]/5">
          {filteredCalls.length > 0 ? filteredCalls.map((call) => (
            <div key={call.id} className="grid grid-cols-6 p-6 items-center transition-colors hover:bg-white/40 group">
              <div className="col-span-1 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#141414] text-[#E4E3E0] flex items-center justify-center font-mono text-xs">
                  {call.customer_name[0]}
                </div>
                <span className="font-bold text-sm">{call.customer_name}</span>
              </div>
              <div className="col-span-1 font-mono text-xs opacity-70">
                {call.customer_phone}
              </div>
              <div className="col-span-1 text-xs italic opacity-80">
                {call.interest}
              </div>
              <div className="col-span-1">
                <span className={`px-2 py-1 rounded text-[10px] font-mono border ${getStatusColor(call.status)}`}>
                  {call.status.toUpperCase()}
                </span>
              </div>
              <div className="col-span-1 text-[10px] font-mono text-blue-600 font-bold">
                {call.appointment_slot || '-'}
              </div>
              <div className="col-span-1 text-xs opacity-60">
                {call.notes}
              </div>
            </div>
          )) : (
            <div className="p-20 text-center font-mono text-xs opacity-30">
              NO_LEADS_FOUND_IN_SYSTEM
            </div>
          )}
        </div>
      </div>
      
      <div className="mt-8 flex justify-between items-center px-4">
        <p className="text-[10px] font-mono opacity-40 italic tracking-widest">
          Total Logs: {filteredCalls.length} | Database: SQLite_VFS
        </p>
      </div>
    </div>
  );
}
