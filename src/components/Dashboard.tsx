import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Save, CheckCircle, Settings } from 'lucide-react';
import { motion } from 'motion/react';

export default function Dashboard() {
  const [profile, setProfile] = useState({
    name: '',
    category: 'Hospital',
    services: '',
    hours: '9 AM - 6 PM',
    pricing: '',
    instructions: '',
    whatsapp_number: '',
    whatsapp_enabled: false,
    whatsapp_api_key: '',
    whatsapp_template: 'Hello {{name}}, thank you for calling {{business}}. Your request for {{interest}} has been noted.'
  });
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [showWhatsappModal, setShowWhatsappModal] = useState(false);
  const [slots, setSlots] = useState<{ id?: number, date: string, time: string, duration: string }[]>([]);
  const [newSlot, setNewSlot] = useState({ date: '', time: '', duration: '30 mins' });

  useEffect(() => {
    api.business.get().then(data => {
      if (data) {
        setProfile({
          ...data,
          name: data.name || '',
          services: data.services || '',
          hours: data.hours || '',
          pricing: data.pricing || '',
          instructions: data.instructions || '',
          whatsapp_number: data.whatsapp_number || '',
          whatsapp_enabled: !!data.whatsapp_enabled,
          whatsapp_api_key: data.whatsapp_api_key || '',
          whatsapp_template: data.whatsapp_template || 'Hello {{name}}, thank you for calling {{business}}. Your request for {{interest}} has been noted.'
        });
      }
      setLoading(false);
    });
    fetchSlots();
  }, []);

  const fetchSlots = async () => {
    const data = await api.slots.list();
    setSlots(data);
  };

  const handleAddSlot = async () => {
    if (!newSlot.date || !newSlot.time) return;
    await api.slots.save(newSlot);
    setNewSlot({ date: '', time: '', duration: '30 mins' });
    fetchSlots();
  };

  const handleDeleteSlot = async (id: number) => {
    await api.slots.delete(id);
    fetchSlots();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.business.save(profile);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (loading) return <div className="font-mono text-xs p-10">LOADING_SYSTEM_PROFILES...</div>;

  return (
    <div className="max-w-4xl">
      <header className="mb-12">
        <h2 className="text-4xl font-mono font-bold italic mb-2">BUSINESS CONFIG</h2>
        <p className="text-sm opacity-60">Set up your business parameters to train the AI voice engine.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2">
          <form onSubmit={handleSave} className="space-y-8 glass-card p-8 bg-white/30">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-[10px] uppercase tracking-widest opacity-50 mb-2">Business Name</label>
                <input
                  type="text"
                  className="tech-input"
                  placeholder="Phoenix Medical Center"
                  value={profile.name}
                  onChange={e => setProfile({...profile, name: e.target.value})}
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-widest opacity-50 mb-2">Category</label>
                <select
                  className="tech-input bg-transparent"
                  value={profile.category}
                  onChange={e => {
                    const cat = e.target.value;
                    const updates: any = { category: cat };
                    if (cat === 'Hospital' && !profile.services) {
                      updates.services = "OPD, Emergency, Cardiology, Pediatrics, General Surgery, Laboratory, Pharmacy";
                      updates.instructions = "Always ask patient name and specific health problem. Collect preferred time for appointment.";
                    }
                    setProfile({...profile, ...updates});
                  }}
                >
                  <option>Hospital</option>
                  <option>Product Sales</option>
                  <option>Education</option>
                  <option>E-Commerce</option>
                  <option>Custom</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-widest opacity-50 mb-2">Services Offered</label>
              <textarea
                className="tech-input min-h-[100px] py-1"
                placeholder="List services like Cardiology, Pediatrics, OPD..."
                value={profile.services}
                onChange={e => setProfile({...profile, services: e.target.value})}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-[10px] uppercase tracking-widest opacity-50 mb-2">Working Hours</label>
                <input
                  type="text"
                  className="tech-input"
                  placeholder="Mon-Sat, 9AM-8PM"
                  value={profile.hours}
                  onChange={e => setProfile({...profile, hours: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-widest opacity-50 mb-2">Pricing Details (Optional)</label>
                <input
                  type="text"
                  className="tech-input"
                  placeholder="Consultation starts at ₹500"
                  value={profile.pricing}
                  onChange={e => setProfile({...profile, pricing: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-widest opacity-50 mb-2">AI Custom Instructions</label>
              <textarea
                className="tech-input min-h-[100px] py-1"
                placeholder="Example: Ask if they have an appointment ID or are a new patient."
                value={profile.instructions}
                onChange={e => setProfile({...profile, instructions: e.target.value})}
              />
            </div>

            <div className="pt-6 border-t border-[#141414]/10">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-mono font-bold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  WHATSAPP_INTEGRATION
                </h3>
                <button 
                  type="button" 
                  onClick={() => setShowWhatsappModal(true)}
                  className="flex items-center gap-2 text-[10px] uppercase font-bold bg-white/40 px-3 py-1.5 rounded-full hover:bg-white/60 transition-all border border-[#141414]/10"
                >
                  <Settings size={14} />
                  Configure
                </button>
              </div>
              <div className="bg-white/10 p-4 rounded-xl flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-[10px] font-mono opacity-50 uppercase">Current Status</p>
                  <p className="text-xs font-bold font-mono">
                    {profile.whatsapp_enabled ? 'ACTIVE_AUTOMATION' : 'INACTIVE'}
                  </p>
                </div>
                {profile.whatsapp_number && (
                  <div className="text-right">
                    <p className="text-[10px] font-mono opacity-50 uppercase">Connected Number</p>
                    <p className="text-xs font-mono">{profile.whatsapp_number}</p>
                  </div>
                )}
              </div>
              <p className="mt-2 text-[10px] opacity-50 italic">AI will send a summary message to customers automatically after a voice call disconnects.</p>
            </div>

            {profile.category === 'Hospital' && (
              <div className="pt-6 border-t border-[#141414]/10">
                <h3 className="text-lg font-mono font-bold mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  APPOINTMENT_SLOTS
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <input 
                    type="date" 
                    className="tech-input" 
                    value={newSlot.date} 
                    onChange={e => setNewSlot({...newSlot, date: e.target.value})} 
                  />
                  <input 
                    type="time" 
                    className="tech-input" 
                    value={newSlot.time} 
                    onChange={e => setNewSlot({...newSlot, time: e.target.value})} 
                  />
                  <button 
                    type="button" 
                    onClick={handleAddSlot}
                    className="tech-button"
                  >
                    Add Slot
                  </button>
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {slots.map(slot => (
                    <div key={slot.id} className="flex justify-between items-center p-2 bg-white/10 rounded font-mono text-xs">
                      <span>{slot.date} at {slot.time} ({slot.duration})</span>
                      <button 
                        type="button" 
                        onClick={() => handleDeleteSlot(slot.id!)}
                        className="text-red-500 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  {slots.length === 0 && <p className="text-[10px] opacity-40 italic">No available slots defined.</p>}
                </div>
              </div>
            )}

            <div className="flex items-center gap-4">
              <button type="submit" className="tech-button flex items-center gap-2">
                <Save size={16} />
                Deploy Config
              </button>
              {saved && (
                <motion.span 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-green-600 font-mono text-[10px] uppercase font-bold flex items-center gap-1"
                >
                  <CheckCircle size={14} /> System Updated
                </motion.span>
              )}
            </div>
          </form>
        </div>

        <div className="space-y-6">
          <div className="glass-card p-6 bg-white/20">
            <h4 className="text-[10px] uppercase tracking-widest opacity-50 mb-4">Deployment Status</h4>
            <div className="flex items-center gap-2 text-green-600 mb-2">
              <div className="w-2 h-2 rounded-full bg-green-600 animate-pulse" />
              <span className="font-mono text-xs">VOICE_ENGINE_ACTIVE</span>
            </div>
            <p className="text-xs">Your AI agent is currently synchronized with the settings provided. Standard Hinglish voice is active.</p>
          </div>

          <div className="glass-card p-6 bg-[#141414] text-[#E4E3E0]">
            <h4 className="text-[10px] uppercase tracking-widest opacity-30 mb-4">Training Metrics</h4>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span>Knowledge Base</span>
                  <span>{profile.services ? '85%' : '20%'}</span>
                </div>
                <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                  <div className={`h-full bg-white transition-all duration-500`} style={{ width: profile.services ? '85%' : '20%' }} />
                </div>
              </div>
              <p className="text-[10px] opacity-50 leading-relaxed italic">
                "Hi, main Phoenix Medical Center ki assistant hoon. Main aapki appointments schedule karne mein madad kar sakti hoon."
              </p>
            </div>
          </div>
        </div>
      </div>

      {showWhatsappModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#141414] border border-white/10 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="p-6 border-b border-white/5">
              <h3 className="text-xl font-mono font-bold text-white flex items-center gap-2">
                <Settings size={20} className="text-green-500" />
                WHATSAPP_CONFIG
              </h3>
            </div>
            
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-[10px] uppercase tracking-widest opacity-50 text-white mb-2">Business Number</label>
                <input
                  type="text"
                  className="tech-input bg-white/5 text-white"
                  placeholder="+91 98765 43210"
                  value={profile.whatsapp_number}
                  onChange={e => setProfile({...profile, whatsapp_number: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-widest opacity-50 text-white mb-2">WhatsApp API Key / Token</label>
                <input
                  type="password"
                  className="tech-input bg-white/5 text-white"
                  placeholder="················"
                  value={profile.whatsapp_api_key}
                  onChange={e => setProfile({...profile, whatsapp_api_key: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-widest opacity-50 text-white mb-2">Message Template</label>
                <textarea
                  className="tech-input bg-white/5 text-white min-h-[100px]"
                  placeholder="Use {{name}}, {{interest}}, {{business}} as placeholders."
                  value={profile.whatsapp_template}
                  onChange={e => setProfile({...profile, whatsapp_template: e.target.value})}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-white opacity-70">Automation Status</span>
                <div 
                  className={`w-12 h-6 rounded-full relative transition-colors cursor-pointer ${profile.whatsapp_enabled ? 'bg-green-500' : 'bg-white/10'}`}
                  onClick={() => setProfile({...profile, whatsapp_enabled: !profile.whatsapp_enabled})}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${profile.whatsapp_enabled ? 'left-7' : 'left-1'}`} />
                </div>
              </div>
            </div>

            <div className="p-6 bg-white/5 flex gap-3">
              <button 
                onClick={() => setShowWhatsappModal(false)}
                className="flex-1 py-3 font-mono text-[10px] uppercase font-bold text-white/50 hover:text-white transition-colors"
              >
                Close
              </button>
              <button 
                onClick={() => {
                  api.business.save(profile);
                  setShowWhatsappModal(false);
                }}
                className="flex-1 py-3 bg-green-500 font-mono text-[10px] uppercase font-bold text-white rounded-lg hover:bg-green-600 transition-colors"
              >
                Save & Apply
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
