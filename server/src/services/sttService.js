import { env } from '../config/env.js';

const SAMPLE_VOICE_TRANSCRIPTS = {
  or: 'ଶହୀଦ ନଗର ୱାର୍ଡ ୩୪ରେ ଗତ ୩ ଦିନ ଧରି ପାଣି ପାଇପ୍ ଫାଟି ମଇଳା ପାଣି ଆସୁଛି। ତୁରନ୍ତ ମରାମତି କରାଯାଉ।',
  hi: 'बादामबाड़ी बस स्टैंड के पास ट्रांसफार्मर में बार-बार स्पार्किंग हो रही है और बिजली गुल है।',
  en: 'Broken culvert and severe waterlogging near Ainthapali Chowk blocking ambulance access since morning.',
  bn: 'ওয়ার্ড ১২-তে রাস্তার স্ট্রিট লাইট গত চার দিন ধরে জ্বলছে না এবং রাতে চলাচল বিপজ্জনক হয়ে উঠেছে।',
  ta: 'மெயின் ரோடு குடிநீர் குழாயில் உடைப்பு ஏற்பட்டு கழிவுநீர் கலந்த குடிநீர் வருகிறது.',
  te: 'వార్డు 18లో డ్రైనేజీ మూత విరిగిపోయి రోడ్డుపై మురుగునీరు ప్రవహిస్తోంది.'
};

export async function transcribeSpeech({ transcript = '', language = 'or', useSample = false }) {
  const cleaned = (transcript || '').trim();

  if (useSample || !cleaned) {
    const sample = SAMPLE_VOICE_TRANSCRIPTS[language] || SAMPLE_VOICE_TRANSCRIPTS.en;
    return {
      provider: env.sttProvider,
      language,
      transcript: sample,
      confidence: 0.94,
      mode: 'demo_voice_sample',
      note: 'Simulated regional voice capture via pluggable STT fallback (Web Speech API / Bhashini-ready interface).'
    };
  }

  return {
    provider: env.sttProvider,
    language,
    transcript: cleaned.replace(/\s+/g, ' '),
    confidence: 0.96,
    mode: 'webspeech_transcript',
    note: 'Captured via browser Web Speech API and normalized by GrievanceFlow STT service.'
  };
}
