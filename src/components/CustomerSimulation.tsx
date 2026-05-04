import React, { useState, useEffect, useRef } from 'react';
import { useVoice } from '../hooks/useVoice';
import { generateAIResponse, extractLeadData } from '../services/ai';
import { api } from '../services/api';
import { Phone, PhoneOff, Mic, MicOff, User, Activity, Brain, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function CustomerSimulation() {
  const [inCall, setInCall] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [messages, setMessages] = useState<{ role: 'user' | 'model', parts: { text: string }[] }[]>([]);
  const [liveData, setLiveData] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [whatsappReceived, setWhatsappReceived] = useState(false);
  const { isListening, transcript, startListening, stopListening, speak, setTranscript } = useVoice();
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadProfile = async () => {
      const p = await api.business.get();
      if (p && p.category === 'Hospital') {
        const slots = await api.slots.list();
        setProfile({ ...p, slots });
      } else {
        setProfile(p);
      }
    };
    loadProfile();
  }, []);

  useEffect(() => {
    if (transcript && !isListening) {
      handleUserSpeech(transcript);
      setTranscript("");
    }
  }, [transcript, isListening]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const startCall = async () => {
    if (!profile) return alert("Please configure business first");
    setInCall(true);
    setMessages([]);
    setWhatsappReceived(false);
    setIsProcessing(true);

    const greeting = `Someone just called ${profile.name}. Greet them professionally in Hinglish.`;
    const res = await generateAIResponse([{ role: 'user', parts: [{ text: greeting }] }], profile);
    
    setMessages([{ role: 'model', parts: [{ text: res }] }]);
    speak(res);
    setIsProcessing(false);
  };

  const handleUserSpeech = async (text: string) => {
    if (!text.trim()) return;
    const nextMessages = [...messages, { role: 'user' as const, parts: [{ text }] }];
    setMessages(nextMessages);
    setIsProcessing(true);

    const res = await generateAIResponse(nextMessages, profile);
    const finalHistory = [...nextMessages, { role: 'model' as const, parts: [{ text: res }] }];
    setMessages(finalHistory);
    speak(res);
    setIsProcessing(false);

    // Live Insight Generation (Partial extraction to simulate "real-time")
    const transcriptText = finalHistory.map(m => `${m.role}: ${m.parts[0].text}`).join("\n");
    const insight = await extractLeadData(transcriptText);
    if (insight) setLiveData(insight);
  };

  const endCall = async () => {
    setInCall(false);
    stopListening();
    if (messages.length > 2) {
      const transcriptText = messages.map(m => `${m.role}: ${m.parts[0].text}`).join("\n");
      const lead = await extractLeadData(transcriptText);
      if (lead) {
        await api.calls.save(lead);
        if (profile.whatsapp_enabled) {
          setWhatsappReceived(true);
        }
      }
    }
  };

  return (
    <div className="max-w-6xl mx-auto h-[90vh] flex flex-col lg:flex-row gap-6 p-4">
      {/* Left: Phone UI */}
      <div className="flex-1 bg-[#141414] rounded-[3rem] p-4 shadow-2xl border-[8px] border-white/5 relative overflow-hidden flex flex-col">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-8 bg-black rounded-b-3xl z-20" />
        
        {!inCall ? (
          <div className="flex-1 flex flex-col items-center justify-center text-[#E4E3E0] space-y-8">
            <motion.div 
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center"
            >
              <User size={48} className="opacity-50" />
            </motion.div>
            <div className="text-center">
              <h1 className="text-2xl font-mono font-bold tracking-tighter">DIALER_SIM</h1>
              <p className="text-xs opacity-50 uppercase tracking-widest mt-1">Ready to Connect</p>
            </div>
            <button 
              onClick={startCall}
              className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-lg shadow-green-500/20"
            >
              <Phone size={32} className="text-white" />
            </button>
          </div>
        ) : (
          <>
            <div className="pt-12 px-6 text-center text-[#E4E3E0]">
              <h2 className="text-xl font-bold font-mono tracking-tighter uppercase">{profile?.name}</h2>
              <div className="flex items-center justify-center gap-2 mt-1">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[10px] uppercase font-mono opacity-50 tracking-widest">Ongoing Call</span>
              </div>
            </div>

            <div className="flex-1 px-8 py-10 flex flex-col overflow-hidden">
               <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-6 flex flex-col justify-end pb-4 scrollbar-hide">
                 {messages.map((m, i) => (
                   <motion.div 
                     key={i} 
                     initial={{ opacity: 0, x: m.role === 'user' ? 20 : -20 }}
                     animate={{ opacity: 1, x: 0 }}
                     className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                   >
                     <span className="text-[8px] uppercase tracking-widest opacity-30 mb-1">
                        {m.role === 'user' ? 'Customer' : 'AI Agent'}
                     </span>
                     <div className={`p-4 rounded-2xl max-w-[90%] text-sm font-mono ${
                       m.role === 'user' ? 'bg-white/10 text-white rounded-tr-none' : 'bg-green-500/10 text-green-400 border border-green-500/20 rounded-tl-none'
                     }`}>
                       {m.parts[0].text}
                     </div>
                   </motion.div>
                 ))}
                 {isProcessing && (
                   <div className="flex gap-1 items-center opacity-30">
                     <span className="w-1 h-1 bg-white rounded-full animate-bounce" />
                     <span className="w-1 h-1 bg-white rounded-full animate-bounce delay-75" />
                     <span className="w-1 h-1 bg-white rounded-full animate-bounce delay-150" />
                   </div>
                 )}
               </div>
            </div>

            <div className="p-10 bg-gradient-to-t from-black to-transparent flex flex-col items-center gap-8">
               <div className="flex gap-10 items-center">
                 <button className="w-14 h-14 bg-white/5 rounded-full flex items-center justify-center text-white/50">
                    <MicOff size={20} />
                 </button>
                 <button 
                  onClick={endCall}
                  className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center text-white shadow-xl shadow-red-600/30 active:scale-95 transition-all"
                 >
                    <PhoneOff size={24} />
                 </button>
                 <button 
                  onClick={() => isListening ? stopListening() : startListening()}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                    isListening ? 'bg-green-500 border-4 border-green-200' : 'bg-white/5 text-white/50'
                  }`}
                 >
                    <Mic size={20} className={isListening ? 'text-white' : ''} />
                 </button>
               </div>
            </div>

            <AnimatePresence>
              {whatsappReceived && (
                <motion.div 
                  initial={{ y: 50, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 20, opacity: 0 }}
                  className="absolute bottom-32 left-6 right-6 bg-[#25D366] text-white p-4 rounded-2xl shadow-[0_10px_30px_rgba(37,211,102,0.4)] z-30 flex items-start gap-3 cursor-pointer border border-white/20"
                  onClick={() => setWhatsappReceived(false)}
                >
                  <div className="bg-white/20 p-2 rounded-full mt-1 shrink-0">
                    <MessageSquare size={16} />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest">{profile.name}</span>
                      <span className="text-[8px] opacity-70 italic font-mono uppercase">WhatsApp Now</span>
                    </div>
                    <p className="text-xs leading-tight font-mono">
                      {profile.whatsapp_template
                        ?.replace(/{{name}}/g, liveData?.customer_name || 'Customer')
                        ?.replace(/{{business}}/g, profile.name)
                        ?.replace(/{{interest}}/g, liveData?.interest || 'Call Summary') || 'Thank you for your interest!'}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {/* Right: Live Insights */}
      <div className="w-full lg:w-80 flex flex-col gap-6">
        <div className="glass-card p-6 bg-white/40 flex-1 flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <Brain size={18} className="text-[#141414]" />
            <h3 className="font-mono font-bold text-sm tracking-tight">AI_EXTRACTION_ENGINE</h3>
          </div>

          <div className="space-y-6 flex-1 overflow-y-auto">
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-widest opacity-40">Identified Name</label>
                <div className="font-mono text-xs font-bold border-b border-[#141414]/10 pb-1">
                  {liveData?.customer_name || 'PENDING...'}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-widest opacity-40">Detected Intent</label>
                <div className="font-mono text-xs border-b border-[#141414]/10 pb-1 italic">
                  {liveData?.interest || 'LISTENING_FOR_SIGNALS...'}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-widest opacity-40">Lead Status</label>
                <div className={`text-[10px] font-bold p-1 px-2 rounded w-fit ${
                  liveData?.status === 'Interested' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'
                }`}>
                  {liveData?.status?.toUpperCase() || 'SCANNING'}
                </div>
              </div>
            </div>

            <div className="mt-auto pt-6 border-t border-[#141414]/10">
              <div className="flex items-center gap-2 mb-2">
                <Activity size={12} className="text-green-600" />
                <span className="text-[8px] uppercase font-bold tracking-widest text-[#141414]/60">Processing_Status</span>
              </div>
              <p className="text-[10px] opacity-50 italic">
                {inCall ? 'Analyzing audio spectrum & PII patterns...' : 'Engine standby.'}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-6 bg-[#141414] text-[#E4E3E0]">
          <h4 className="text-[10px] uppercase tracking-widest opacity-30 mb-2">Instructions</h4>
          <p className="text-[10px] opacity-70 leading-relaxed font-mono">
             1. Click Green Dialer to Start.<br/>
             2. Use MIC to talk as Customer.<br/>
             3. AI agent will respond based on business category.
          </p>
        </div>
      </div>
    </div>
  );
}
