export const LANGUAGES = [
  { code: 'or', label: 'Odia (ଓଡ଼ିଆ)', bcp47: 'or-IN' },
  { code: 'hi', label: 'Hindi (हिन्दी)', bcp47: 'hi-IN' },
  { code: 'en', label: 'English (India)', bcp47: 'en-IN' },
  { code: 'bn', label: 'Bengali (বাংলা)', bcp47: 'bn-IN' },
  { code: 'ta', label: 'Tamil (தமிழ்)', bcp47: 'ta-IN' },
  { code: 'te', label: 'Telugu (తెలుగు)', bcp47: 'te-IN' },
  { code: 'mr', label: 'Marathi (मराठी)', bcp47: 'mr-IN' }
];

export const ODISHA_LOCATIONS = {
  Bhubaneswar: {
    center: { lat: 20.2961, lng: 85.8245 },
    wards: [
      { name: 'Ward 34 - Saheed Nagar', lat: 20.2906, lng: 85.8442, landmark: 'Saheed Nagar Main Market' },
      { name: 'Ward 18 - Khandagiri', lat: 20.2569, lng: 85.7792, landmark: 'Khandagiri Square Service Road' },
      { name: 'Ward 22 - Patia', lat: 20.3533, lng: 85.8266, landmark: 'Patia Phase II Square' },
      { name: 'Ward 45 - Old Town', lat: 20.2382, lng: 85.8338, landmark: 'Lingaraj Temple Approach Road' }
    ]
  },
  Cuttack: {
    center: { lat: 20.4625, lng: 85.883 },
    wards: [
      { name: 'Ward 12 - Badambadi', lat: 20.4601, lng: 85.8828, landmark: 'Badambadi Bus Stand' },
      { name: 'Ward 08 - Buxi Bazar', lat: 20.4671, lng: 85.8752, landmark: 'Buxi Bazar Main Crossing' },
      { name: 'Ward 24 - CDA Sector 6', lat: 20.4812, lng: 85.8364, landmark: 'CDA Market Complex' }
    ]
  },
  Rourkela: {
    center: { lat: 22.2604, lng: 84.8536 },
    wards: [
      { name: 'Ward 07 - Civil Township', lat: 22.2271, lng: 84.8286, landmark: 'Civil Township Dispensary' },
      { name: 'Ward 15 - Sector 19', lat: 22.2554, lng: 84.8648, landmark: 'Ambagan Market Square' }
    ]
  },
  Sambalpur: {
    center: { lat: 21.4669, lng: 83.9812 },
    wards: [
      { name: 'Ward 04 - Ainthapali', lat: 21.4847, lng: 83.9921, landmark: 'Ainthapali Chowk' },
      { name: 'Ward 11 - Khetrajpur', lat: 21.4541, lng: 83.9722, landmark: 'Khetrajpur Railway Crossing' }
    ]
  },
  Puri: {
    center: { lat: 19.8135, lng: 85.8312 },
    wards: [
      { name: 'Ward 09 - Grand Road', lat: 19.8049, lng: 85.8261, landmark: 'Grand Road Hospital Lane' },
      { name: 'Ward 03 - Chakratirtha', lat: 19.8012, lng: 85.8471, landmark: 'CT Road Water Tank' }
    ]
  }
};

export function formatRemainingSla(minutes) {
  if (minutes === null || minutes === undefined) return '—';
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (minutes <= 0) {
    return h > 0 ? `Breached ${h}h ${m}m ago` : `Breached ${m}m ago`;
  }
  return h > 0 ? `${h}h ${m}m left` : `${m}m left`;
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
