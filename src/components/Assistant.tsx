import React, { useState, useEffect, useRef } from 'react';
import { useVoice } from '../hooks/useVoice';
import { generateAIResponse, extractLeadData } from '../services/ai';
import { api } from '../services/api';
import { Phone, PhoneOff, Mic, MicOff, Send, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Assistant() {
  const [messages, setMessages] = useState<{ role: 'user' | 'model', parts: { text: string }[] }[]>([]);
  const [inCall, setInCall] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const { isListening, transcript, startListening, stopListening, speak, setTranscript } = useVoice();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [whatsappSent, setWhatsappSent] = useState(false);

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
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (transcript && !isListening) {
      handleUserAction(transcript);
      setTranscript("");
    }
  }, [transcript, isListening]);

  const handleUserAction = async (text: string) => {
    if (!text.trim()) return;
    
    // Clear transcript immediately to prevent double processing
    setTranscript("");

    const newHistory = [...messages, { role: 'user' as const, parts: [{ text }] }];
    setMessages(newHistory);
    setIsProcessing(true);

    const aiRes = await generateAIResponse(newHistory, profile);
    setMessages([...newHistory, { role: 'model' as const, parts: [{ text: aiRes }] }]);
    speak(aiRes);
    setIsProcessing(false);
  };

  const startCall = async (type: 'incoming' | 'outgoing') => {
    if (!profile) return alert("Please set up your business profile first!");
    setInCall(true);
    setMessages([]);
    setWhatsappSent(false);
    setIsProcessing(true);
    
    let initialText = "";
    if (type === 'outgoing') {
      initialText = "Hello, call start kijiye aur pitch kijiye hamara business client ko.";
    } else {
      initialText = `Someone just called Phoenix Medical Center. Please greet them according to our business protocol: "Namaste, ${profile.name} se bol rahe hain. Kaise madad kar sakte hain?"`;
    }

    const initialPrompt = [{ role: 'user' as const, parts: [{ text: initialText }] }];
    const aiRes = await generateAIResponse(initialPrompt, profile);
    setMessages([{ role: 'model' as const, parts: [{ text: aiRes }] }]);
    speak(aiRes);
    setIsProcessing(false);
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const endCall = async () => {
    setInCall(false);
    stopListening();
    
    if (messages.length > 2) {
      // Extract data for CRM
      const transcriptText = messages.map(m => `${m.role}: ${m.parts[0].text}`).join("\n");
      const lead = await extractLeadData(transcriptText);
      if (lead) {
        await api.calls.save(lead);
        if (profile.whatsapp_enabled) {
          setWhatsappSent(true);
          setTimeout(() => setWhatsappSent(false), 5000);
        }
      }
    }
  };

  return (
    <div className="max-w-5xl h-full flex flex-col">
       <header className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-4xl font-mono font-bold italic mb-2 uppercase">AI Voice Engine</h2>
          <p className="text-sm opacity-60">Interactive simulation of AI-to-Customer voice conversations.</p>
        </div>
        
        <div className="flex gap-4">
          {!inCall ? (
            <>
              <button 
                onClick={() => startCall('incoming')}
                className="tech-button border border-[#141414] bg-transparent text-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] flex items-center gap-2"
              >
                <Phone size={16} /> Simulate Incoming
              </button>
              <button 
                onClick={() => startCall('outgoing')}
                className="tech-button flex items-center gap-2"
              >
                <Phone size={16} /> Start Outbound
              </button>
            </>
          ) : (
            <button 
              onClick={endCall}
              className="px-6 py-2 bg-red-600 text-white font-mono text-sm uppercase flex items-center gap-2"
            >
              <PhoneOff size={16} /> End Call & Log
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-8 min-h-0">
        {/* Chat / Transcript Area */}
        <div className="lg:col-span-3 flex flex-col bg-white/30 glass-card p-6 overflow-hidden">
          <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2">
            <AnimatePresence initial={false}>
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[80%] p-4 rounded-2xl font-mono text-sm ${
                    m.role === 'user' 
                      ? 'bg-[#141414] text-[#E4E3E0] rounded-tr-none' 
                      : 'bg-white/60 border border-[#141414]/10 rounded-tl-none'
                  }`}>
                    <p>{m.parts[0].text}</p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {isProcessing && (
              <div className="flex justify-start">
                <div className="bg-white/40 p-4 rounded-2xl rounded-tl-none font-mono text-xs italic opacity-50 animate-pulse">
                  AI IS PROCESSING AUDIO...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <AnimatePresence>
            {whatsappSent && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mb-4 bg-green-500/10 border border-green-500/20 p-3 rounded-lg flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <MessageSquare size={16} className="text-green-600" />
                  <span className="font-mono text-[10px] text-green-700 font-bold uppercase">WhatsApp Summary Sent Successfully</span>
                </div>
                <span className="text-[10px] opacity-40 font-mono italic">API: SIMULATED (TWILIO_HOOK)</span>
              </motion.div>
            )}
          </AnimatePresence>

          {inCall && (
            <div className="flex items-center gap-3 bg-[#141414] p-3 rounded-xl">
              <button
                onClick={toggleListening}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                  isListening ? 'bg-red-500 scale-110 shadow-[0_0_20px_rgba(239,68,68,0.5)]' : 'bg-white/20'
                }`}
              >
                {isListening ? <Mic size={20} className="text-white" /> : <MicOff size={20} className="text-white opacity-50" />}
              </button>
              <div className="flex-1 text-white/50 font-mono text-[10px] uppercase">
                {isListening ? 'Streaming live audio... click to stop' : 'Click microphone to speak as customer'}
              </div>
            </div>
          )}
        </div>

        {/* Status / Live Monitor */}
        <div className="space-y-6">
          <div className="glass-card p-6 bg-[#141414] text-[#E4E3E0]">
             <h4 className="text-[10px] uppercase tracking-widest opacity-30 mb-4">Voice Engine Monitor</h4>
             <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] opacity-50 uppercase">Latency</span>
                  <span className="font-mono text-xs text-green-400">184ms</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] opacity-50 uppercase">Language</span>
                  <span className="font-mono text-xs">EN-HI (Hinglish)</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] opacity-50 uppercase">Sentiment</span>
                  <span className="font-mono text-xs italic">Positive</span>
                </div>
             </div>
          </div>

          <div className="glass-card p-6 bg-white/20">
            <h4 className="text-[10px] uppercase tracking-widest opacity-50 mb-4">WhatsApp Hook</h4>
            <p className="text-[10px] mb-4 opacity-70">
              {profile?.whatsapp_enabled 
                ? "Active: Automatic summary message dispatch on disconnect." 
                : "Inactive: Enable in Dashboard to send automated follow-ups."}
            </p>
            {profile?.whatsapp_enabled && (
              <div className="bg-white/40 p-3 rounded text-[10px] border-l-2 border-green-500 font-mono">
                <span className="opacity-40 block mb-1 text-[8px] font-bold">LIVE_PREVIEW:</span>
                {profile?.whatsapp_template
                  ?.replace(/{{name}}/g, 'Valued Customer')
                  ?.replace(/{{business}}/g, profile.name || 'Business')
                  ?.replace(/{{interest}}/g, 'Appointment Details') || 'No template defined.'}
              </div>
            )}
          </div>
          
          <div className="bg-[#141414]/5 rounded-xl p-4 text-[10px] border border-[#141414]/10">
            <h5 className="font-bold mb-1 opacity-50 uppercase tracking-tighter">AI Logic Note</h5>
            <p className="opacity-70">Model automatically extracting PII using Gemini 3 Flash to update database after DISCONNECT signal.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
