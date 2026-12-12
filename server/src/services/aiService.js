import { env } from '../config/env.js';

const LANGUAGE_LABELS = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  or: 'Odia (ଓଡ଼ିଆ)',
  bn: 'Bengali (বাংলা)',
  ta: 'Tamil (தமிழ்)',
  te: 'Telugu (తెలుగు)',
  mr: 'Marathi (मराठी)'
};

// Curated multilingual civic phrase dictionary for clean offline/mock translation
const PHRASE_TRANSLATIONS = [
  {
    patterns: ['ପାଣି ପାଇପ୍', 'ମଇଳା ପାଣି', 'ପିଇବା ପାଣି'],
    english:
      'Water supply pipeline has ruptured and contaminated dirty water is entering household taps, creating an acute drinking water crisis.'
  },
  {
    patterns: ['ପାଣି ପ୍ରେସର', 'ପାଣି ଉଠୁନାହିଁ'],
    english:
      'Municipal drinking water pressure is critically low during supply hours and water fails to reach upper floors.'
  },
  {
    patterns: ['ଡ୍ରେନ୍ ସ୍ଲାବ୍', 'ଖାଲ', 'ଦୁର୍ଘଟଣା'],
    english:
      'A storm drain slab has collapsed and a deep road pothole is causing accidents for commuters.'
  },
  {
    patterns: ['ଷ୍ଟ୍ରିଟ୍ ଲାଇଟ୍', 'ଜଳୁନାହିଁ', 'ଅସୁରକ୍ଷିତ'],
    english:
      'Streetlights along the main road corridor are non-functional, leaving the area dark and unsafe for pedestrians at night.'
  },
  {
    patterns: ['पानी की पाइप', 'गंदा पानी', 'पीने के पानी', 'बदबूदार'],
    english:
      'The drinking water supply line is damaged and foul-smelling contaminated water is coming through household taps.'
  },
  {
    patterns: ['ट्रांसफार्मर', 'स्पार्किंग', 'बिजली गुल', 'चिंगारी', 'वोल्टेज'],
    english:
      'An electricity distribution transformer/feeder cable is sparking repeatedly with severe voltage fluctuations and prolonged power outage.'
  },
  {
    patterns: ['नाला जाम', 'गंदा पानी सड़क', 'अस्पताल'],
    english:
      'A clogged municipal drain is overflowing onto the road near the hospital lane, creating sanitation and public health hazards.'
  },
  {
    patterns: ['कचरा', 'कूड़ा', 'सफाई'],
    english:
      'Municipal solid waste has not been collected for multiple days, causing foul odor and unhygienic conditions.'
  },
  {
    patterns: ['सड़क', 'गड्ढा', 'जलजमाव'],
    english:
      'Severe road damage and waterlogging are obstructing vehicular movement and emergency access.'
  }
];

const GLOSSARY_MAP = {
  // Odia civic terms
  'ପାଣି': 'water',
  'ପାଇପ୍': 'pipeline',
  'ମଇଳା': 'dirty/contaminated',
  'ରାସ୍ତା': 'road',
  'ଖାଲ': 'pothole',
  'ଡ୍ରେନ୍': 'drain',
  'ବିଜୁଳି': 'electricity',
  'ଟ୍ରାନ୍ସଫର୍ମର': 'transformer',
  'ଅଳିଆ': 'garbage/waste',
  'ଲାଇଟ୍': 'streetlight',
  'ଡାକ୍ତରଖାନା': 'hospital',
  'ୱାର୍ଡ': 'Ward',
  'ଦିନ': 'days',
  // Hindi civic terms
  'पानी': 'water',
  'पाइप': 'pipeline',
  'गंदा': 'contaminated',
  'सड़क': 'road',
  'गड्ढा': 'pothole',
  'नाला': 'drain',
  'बिजली': 'electricity',
  'ट्रांसफार्मर': 'transformer',
  'कचरा': 'garbage',
  'अस्पताल': 'hospital',
  'वार्ड': 'Ward',
  'दिन': 'days'
};

const DEPARTMENT_RULES = [
  {
    code: 'WATER_SUPPLY',
    name: 'Municipal Water Supply & WATCO',
    category: 'Water Contamination & Leakage',
    portal: 'Jana Sunani (Odisha)',
    keywords: [
      'water',
      'pipe',
      'pipeline',
      'tap',
      'drinking',
      'watco',
      'pressure',
      'contaminated',
      'leak',
      'borewell',
      'ପାଣି',
      'ପାଇପ୍',
      'पानी',
      'पाइप',
      'नल'
    ],
    rationale:
      'Detected water distribution / pipeline contamination / pressure keywords; routed to Municipal Water Supply & WATCO.'
  },
  {
    code: 'ELECTRICITY',
    name: 'Electricity Distribution (TPCODL / WESCO)',
    category: 'Power Outage & Electrical Hazard',
    portal: 'CPGRAMS (Central)',
    keywords: [
      'electric',
      'power',
      'transformer',
      'spark',
      'voltage',
      'feeder',
      'outage',
      'blackout',
      'wire',
      'pole',
      'बिजली',
      'ट्रांसफार्मर',
      'स्पार्किंग',
      'वोल्टेज',
      'ବିଜୁଳି'
    ],
    rationale:
      'Detected electrical grid, transformer, or power outage hazard; routed to Electricity Distribution (TPCODL / WESCO).'
  },
  {
    code: 'PWD_ROADS',
    name: 'Public Works & Urban Roads',
    category: 'Road Damage & Drainage',
    portal: 'Jana Sunani (Odisha)',
    keywords: [
      'road',
      'pothole',
      'culvert',
      'bridge',
      'slab',
      'storm drain',
      'waterlogging',
      'asphalt',
      'highway',
      'accident',
      'ଖାଲ',
      'ରାସ୍ତା',
      'ସ୍ଲାବ୍',
      'सड़क',
      'गड्ढा'
    ],
    rationale:
      'Detected road surface damage, culvert failure, or structural drain collapse; routed to Public Works & Urban Roads.'
  },
  {
    code: 'HEALTH_SANITATION',
    name: 'Public Health & Municipal Sanitation',
    category: 'Solid Waste & Sanitation',
    portal: 'Jana Sunani (Odisha)',
    keywords: [
      'garbage',
      'waste',
      'sanitation',
      'mosquito',
      'stench',
      'drainage',
      'sewage',
      'dispensary',
      'hospital',
      'overflow',
      'नाला',
      'कचरा',
      'सफाई',
      'अस्पताल',
      'ଅଳିଆ'
    ],
    rationale:
      'Detected solid waste, sewage overflow, or public health sanitation hazard; routed to Public Health & Municipal Sanitation.'
  },
  {
    code: 'URBAN_TRANSPORT',
    name: 'Urban Transport & Street Lighting',
    category: 'Street Lighting & Traffic',
    portal: 'Jana Sunani (Odisha)',
    keywords: [
      'streetlight',
      'street light',
      'lamp',
      'signal',
      'traffic',
      'bus stop',
      'dark',
      'ଷ୍ଟ୍ରିଟ୍ ଲାଇଟ୍',
      'ଲାଇଟ୍',
      'लैंप'
    ],
    rationale:
      'Detected public corridor illumination or urban transit infrastructure issue; routed to Urban Transport & Street Lighting.'
  },
  {
    code: 'REVENUE_CIVIC',
    name: 'Civic Certificates & Revenue Services',
    category: 'Civic Certificates & Entitlements',
    portal: 'CPGRAMS (Central)',
    keywords: [
      'certificate',
      'ration',
      'pension',
      'land',
      'patta',
      'birth',
      'income',
      'tehsil',
      'delayed',
      'document'
    ],
    rationale:
      'Detected administrative certificate or citizen entitlement delay; routed to Civic Certificates & Revenue Services.'
  }
];

function inferSeverity(textLower) {
  const criticalTerms = [
    'spark',
    'fire',
    'accident',
    'hospital',
    'ambulance',
    'collapsed',
    'electrocution',
    'contaminated',
    'emergency',
    'স্পାର୍କ',
    'स्पार्किंग',
    'दुर्घटना',
    'ଦୁର୍ଘଟଣା'
  ];
  const highTerms = [
    'broken',
    'burst',
    'outage',
    'foul',
    'overflow',
    'flood',
    'waterlogging',
    '3 days',
    '4 days',
    '5 days',
    'days',
    'ଦିନ',
    'दिन',
    'गंदा',
    'ମଇଳା'
  ];

  if (criticalTerms.some((t) => textLower.includes(t))) return 'CRITICAL';
  if (highTerms.some((t) => textLower.includes(t))) return 'HIGH';
  if (textLower.includes('low pressure') || textLower.includes('delay')) return 'LOW';
  return 'MEDIUM';
}

function deterministicTranslate(originalText, sourceLanguage, district, ward) {
  const trimmed = (originalText || '').trim();
  if (!trimmed) return '';
  if (sourceLanguage === 'en' && /^[\x00-\x7F\s.,;:'"!?()-]+$/.test(trimmed)) {
    return trimmed;
  }

  for (const entry of PHRASE_TRANSLATIONS) {
    if (entry.patterns.some((p) => trimmed.includes(p))) {
      const locNote = [ward, district].filter(Boolean).join(', ');
      return locNote ? `${entry.english} (Location: ${locNote}).` : entry.english;
    }
  }

  // Fallback glossary replacement for mixed regional text
  let translated = trimmed;
  for (const [nativeTerm, engTerm] of Object.entries(GLOSSARY_MAP)) {
    translated = translated.split(nativeTerm).join(engTerm);
  }

  if (translated === trimmed && sourceLanguage !== 'en') {
    const langLabel = LANGUAGE_LABELS[sourceLanguage] || sourceLanguage;
    return `[Translated from ${langLabel}] Citizen reports civic issue in ${ward || district || 'local ward'}: "${trimmed}"`;
  }

  return translated;
}

function buildOfficialBrief({
  subject,
  translatedText,
  category,
  severity,
  departmentName,
  portalTarget,
  district,
  ward,
  landmark,
  sourceLanguage,
  originalText
}) {
  return [
    `GRIEVANCE BRIEF FOR ${portalTarget.toUpperCase()}`,
    `--------------------------------------------------`,
    `Subject       : ${subject}`,
    `Department    : ${departmentName}`,
    `Category      : ${category}`,
    `Urgency       : ${severity}`,
    `Location      : ${[landmark, ward, district].filter(Boolean).join(', ')}`,
    `Source Lang   : ${LANGUAGE_LABELS[sourceLanguage] || sourceLanguage}`,
    ``,
    `Structured English Description:`,
    translatedText,
    ``,
    `Preserved Citizen Statement (${sourceLanguage}):`,
    originalText
  ].join('\n');
}

async function tryExternalLlm({ originalText, sourceLanguage, district, ward, landmark }) {
  if (env.llmProvider === 'openai' && env.openAiApiKey) {
    const prompt = `You are a civic grievance intake structuring assistant for Indian public portals (CPGRAMS / Odisha Jana Sunani).
Input language: ${sourceLanguage}. Location: ${[landmark, ward, district].filter(Boolean).join(', ')}.
Original citizen text: """${originalText}"""
Return strictly JSON with keys: translatedText, aiSummary (<= 22 words), subject (<= 12 words), category, severity (CRITICAL|HIGH|MEDIUM|LOW), departmentCode (WATER_SUPPLY|PWD_ROADS|ELECTRICITY|HEALTH_SANITATION|URBAN_TRANSPORT|REVENUE_CIVIC), routingRationale.`;

    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.openAiApiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.2
      })
    });
    if (resp.ok) {
      const data = await resp.json();
      const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');
      if (parsed.translatedText && parsed.departmentCode) {
        return { ...parsed, provider: 'openai' };
      }
    }
  }
  return null;
}

export async function analyzeGrievanceInput({
  originalText,
  sourceLanguage = 'en',
  district = 'Bhubaneswar',
  ward = 'Ward 34 - Saheed Nagar',
  landmark = ''
}) {
  try {
    const external = await tryExternalLlm({
      originalText,
      sourceLanguage,
      district,
      ward,
      landmark
    });
    if (external) {
      const matchedDept =
        DEPARTMENT_RULES.find((d) => d.code === external.departmentCode) || DEPARTMENT_RULES[0];
      return {
        provider: external.provider,
        sourceLanguage,
        originalText,
        translatedText: external.translatedText,
        aiSummary: external.aiSummary,
        subject: external.subject,
        category: external.category || matchedDept.category,
        severity: external.severity || 'MEDIUM',
        recommendedDepartmentCode: matchedDept.code,
        recommendedDepartmentName: matchedDept.name,
        recommendedPortal: matchedDept.portal,
        routingRationale: external.routingRationale || matchedDept.rationale,
        officialBrief: buildOfficialBrief({
          subject: external.subject,
          translatedText: external.translatedText,
          category: external.category || matchedDept.category,
          severity: external.severity || 'MEDIUM',
          departmentName: matchedDept.name,
          portalTarget: matchedDept.portal,
          district,
          ward,
          landmark,
          sourceLanguage,
          originalText
        })
      };
    }
  } catch {
    // Fall back gracefully to deterministic local civic NLP engine
  }

  const translatedText = deterministicTranslate(originalText, sourceLanguage, district, ward);
  const combinedLower = `${originalText} ${translatedText}`.toLowerCase();

  let bestDept = DEPARTMENT_RULES[0];
  let bestScore = -1;
  for (const rule of DEPARTMENT_RULES) {
    const hits = rule.keywords.reduce(
      (acc, kw) => (combinedLower.includes(kw.toLowerCase()) ? acc + 1 : acc),
      0
    );
    if (hits > bestScore) {
      bestScore = hits;
      bestDept = rule;
    }
  }

  if (bestScore <= 0) {
    bestDept = DEPARTMENT_RULES[5]; // REVENUE_CIVIC default fallback
  }

  const severity = inferSeverity(combinedLower);
  const shortLocation = ward ? ward.replace(/^Ward\s+\d+\s*-\s*/i, '') : district;
  const subject = `${bestDept.category} reported in ${shortLocation || district}`;
  const aiSummary =
    translatedText.length > 150 ? `${translatedText.slice(0, 147).trim()}...` : translatedText;

  const officialBrief = buildOfficialBrief({
    subject,
    translatedText,
    category: bestDept.category,
    severity,
    departmentName: bestDept.name,
    portalTarget: bestDept.portal,
    district,
    ward,
    landmark,
    sourceLanguage,
    originalText
  });

  return {
    provider: 'grievanceflow-multilingual-fallback',
    sourceLanguage,
    originalText,
    translatedText,
    aiSummary,
    subject,
    category: bestDept.category,
    severity,
    recommendedDepartmentCode: bestDept.code,
    recommendedDepartmentName: bestDept.name,
    recommendedPortal: bestDept.portal,
    routingRationale: bestDept.rationale,
    officialBrief
  };
}
