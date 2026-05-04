import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export interface BusinessProfile {
  name: string;
  category: string;
  services: string;
  hours: string;
  pricing?: string;
  instructions?: string;
  slots?: { date: string, time: string, duration: string }[];
}

export interface ExtractedLead {
  customer_name: string;
  customer_phone: string;
  interest: string;
  status: 'Interested' | 'Not Interested' | 'Follow-up';
  notes: string;
  appointment_slot?: string;
}

export async function generateAIResponse(history: { role: 'user' | 'model', parts: { text: string }[] }[], profile: BusinessProfile) {
  const model = "gemini-3-flash-preview";
  
  const isHospital = profile.category.toLowerCase() === 'hospital';
  const availableSlots = profile.slots?.map(s => `${s.date} at ${s.time} (${s.duration})`).join(', ') || 'No specific slots listed, ask for preferred time.';
  
  const systemInstruction = `
    You are a professional AI voice assistant for ${profile.name}, a ${profile.category}.
    Services: ${profile.services}.
    Hours: ${profile.hours}.
    ${profile.pricing ? `Pricing: ${profile.pricing}.` : ''}

    ${isHospital ? `
    HOSPITAL PROTOCOL:
    1. Greeting: Always start with "Namaste, ${profile.name} se bol rahe hain. Kaise madad kar sakte hain?" if it's the beginning.
    2. If user has a problem/symptom, ask for:
       - Patient name?
       - Symptoms details?
       - Preferred date and time for appointment?
    3. Appointment Slots: We have the following available slots: ${availableSlots}. IMPORTANT: Mention these slots if asked, or offer one that fits the user's preference.
    4. Confirmation: When all info is collected, say "Aapka appointment [Date] ke liye confirm kar diya gaya hai."
    ` : ''}

    BEHAVIOR:
    - Language: Use polite, professional "Hinglish" (Hindi + English).
    - Tone: Helpful, empathetic, and professional call center agent.
    - Style: Short, voice-friendly sentences. No long paragraphs.
    - Flow: Ask only ONE question at a time.
    - ${profile.instructions ? `Special Rules: ${profile.instructions}` : ''}
    
    IMPORTANT: Always generate a response. Never stay silent.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: history,
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    const aiText = (response.text && response.text.trim().length > 0) 
      ? response.text.trim() 
      : `Namaste, ${profile.name} se bol rahe hain. Kaise madad kar sakta hoon?`;
    
    console.log(`[AI LOG] Category: ${profile.category} | Response: ${aiText}`);
    return aiText;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Maaf kijiye, system issue aa raha hai. Kripya dubara try karein.";
  }
}

export async function extractLeadData(historyText: string): Promise<ExtractedLead | null> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Extract customer information from this conversation transcript. 
    Transcript:
    ${historyText}

    Return the data in the following JSON format:
    {
      "customer_name": "string or 'Unknown'",
      "customer_phone": "string or 'Unknown'",
      "interest": "summary of what they are interested in",
      "status": "Interested" | "Not Interested" | "Follow-up",
      "notes": "any extra details",
      "appointment_slot": "the specific slot confirmed (e.g. '2024-05-10 at 10:00 AM') or null"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            customer_name: { type: Type.STRING },
            customer_phone: { type: Type.STRING },
            interest: { type: Type.STRING },
            status: { type: Type.STRING, enum: ['Interested', 'Not Interested', 'Follow-up'] },
            notes: { type: Type.STRING },
            appointment_slot: { type: Type.STRING, nullable: true }
          },
          required: ['customer_name', 'customer_phone', 'interest', 'status', 'notes', 'appointment_slot']
        }
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Extraction Error:", error);
    return null;
  }
}
