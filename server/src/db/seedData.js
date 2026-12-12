import bcrypt from 'bcryptjs';

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
const hoursFromNow = (h) => new Date(Date.now() + h * 3600 * 1000).toISOString();

export async function runSeed(pool) {
  const demoPasswordHash = await bcrypt.hash('Demo@1234', 10);

  const departments = [
    ['WATER_SUPPLY', 'Municipal Water Supply & WATCO', 'Jana Sunani (Odisha) / WATCO', 'Urban Municipal Corporations', 'watco-grievance@odisha.gov.in', 'Chief Engineer, WATCO'],
    ['PWD_ROADS', 'Public Works & Urban Roads', 'Jana Sunani (Odisha) / Works Dept', 'State Highways & Municipal Roads', 'pwd-nodal@odisha.gov.in', 'Superintending Engineer, PWD'],
    ['ELECTRICITY', 'Electricity Distribution (TPCODL / WESCO)', 'CPGRAMS / Energy Dept', 'Power Distribution Circles', 'energy-grievance@odisha.gov.in', 'GM Operations, Discom'],
    ['HEALTH_SANITATION', 'Public Health & Municipal Sanitation', 'Jana Sunani (Odisha) / H&UD', 'Municipal Health & Waste Wings', 'sanitation-hud@odisha.gov.in', 'Municipal Health Officer'],
    ['URBAN_TRANSPORT', 'Urban Transport & Street Lighting', 'Jana Sunani (Odisha) / BMC', 'Smart City & Municipal Corridors', 'lighting-bmc@odisha.gov.in', 'Additional Commissioner, BMC'],
    ['REVENUE_CIVIC', 'Civic Certificates & Revenue Services', 'CPGRAMS / Revenue Dept', 'Tehsil & District Collectorate', 'revenue-help@odisha.gov.in', 'Additional District Magistrate']
  ];

  for (const d of departments) {
    await pool.query(
      `INSERT INTO departments (code, name, portal_target, jurisdiction, contact_email, escalation_authority)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (code) DO NOTHING`,
      d
    );
  }

  const policies = [
    ['CRITICAL', 4, 24, 70, 'District Collector / Nodal Commissioner', true],
    ['HIGH', 12, 48, 75, 'Additional District Magistrate', true],
    ['MEDIUM', 24, 72, 80, 'Department Executive Engineer', false],
    ['LOW', 48, 120, 80, 'Ward Nodal Officer', false]
  ];

  for (const p of policies) {
    await pool.query(
      `INSERT INTO sla_policies (severity, response_hours, resolution_hours, reminder_threshold_pct, escalation_level, auto_escalate_on_breach)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (severity) DO NOTHING`,
      p
    );
  }

  const users = [
    ['Subhashree Patra', 'subhashree.patra@citizen.odisha.in', '+91-94371-22104', demoPasswordHash, 'CITIZEN', null, 'Bhubaneswar', 'or'],
    ['Rajesh Mohanty', 'rajesh.mohanty@citizen.odisha.in', '+91-94382-55910', demoPasswordHash, 'CITIZEN', null, 'Cuttack', 'hi'],
    ['Ananya Behera', 'ananya.behera@citizen.odisha.in', '+91-94375-88321', demoPasswordHash, 'CITIZEN', null, 'Rourkela', 'en'],
    ['Prakash Narayan Das', 'prakash.das@odisha.gov.in', '+91-94370-10012', demoPasswordHash, 'OFFICER', 'WATER_SUPPLY', 'Bhubaneswar', 'en'],
    ['Meenakshi Sahu', 'meenakshi.sahu@odisha.gov.in', '+91-94370-10045', demoPasswordHash, 'OFFICER', 'PWD_ROADS', 'Cuttack', 'en']
  ];

  const userIds = {};
  for (const u of users) {
    await pool.query(
      `INSERT INTO users (name, email, phone, password_hash, role, department_code, district, preferred_language)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (email) DO NOTHING`,
      u
    );
    const { rows } = await pool.query('SELECT id FROM users WHERE email = $1', [u[1]]);
    userIds[u[1]] = rows[0].id;
  }

  const subhashree = userIds['subhashree.patra@citizen.odisha.in'];
  const rajesh = userIds['rajesh.mohanty@citizen.odisha.in'];
  const ananya = userIds['ananya.behera@citizen.odisha.in'];
  const prakash = userIds['prakash.das@odisha.gov.in'];
  const meenakshi = userIds['meenakshi.sahu@odisha.gov.in'];

  const grievances = [
    {
      code: 'GF-OD-2026-0101',
      citizenId: subhashree,
      officerId: prakash,
      dept: 'WATER_SUPPLY',
      recDept: 'WATER_SUPPLY',
      mode: 'MOCK_AUTHORIZED',
      portal: 'Jana Sunani (Odisha)',
      ref: 'JSN-OD-2026-88412',
      lang: 'or',
      orig: 'ଶହୀଦ ନଗର ୱାର୍ଡ ୩୪ରେ ଗତ ୩ ଦିନ ଧରି ପାଣି ପାଇପ୍ ଫାଟି ମଇଳା ପାଣି ଆସୁଛି। ପିଇବା ପାଣି ପାଇଁ ବହୁତ ଅସୁବିଧା ହେଉଛି।',
      trans: 'For the past 3 days in Saheed Nagar Ward 34, a broken water pipeline has been supplying contaminated dirty water. Residents are facing severe difficulty getting safe drinking water.',
      summary: 'Contaminated drinking water supply due to burst distribution main in Saheed Nagar Ward 34 for 3 consecutive days.',
      subject: 'Burst pipeline causing contaminated drinking water in Saheed Nagar Ward 34',
      desc: 'For the past 3 days in Saheed Nagar Ward 34, a broken water pipeline has been supplying contaminated dirty water. Immediate pipeline isolation and repair requested.',
      cat: 'Water Contamination & Leakage',
      sev: 'HIGH',
      status: 'ESCALATED',
      dist: 'Bhubaneswar',
      ward: 'Ward 34 - Saheed Nagar',
      landmark: 'Near Saheed Nagar Main Market Gate',
      lat: 20.2906,
      lng: 85.8442,
      consentAt: hoursAgo(56),
      slaDue: hoursAgo(8),
      reminderAt: hoursAgo(18),
      escLevel: 1,
      escAt: hoursAgo(6),
      resolvedAt: null,
      createdAt: hoursAgo(56),
      updatedAt: hoursAgo(6)
    },
    {
      code: 'GF-OD-2026-0102',
      citizenId: rajesh,
      officerId: prakash,
      dept: 'WATER_SUPPLY',
      recDept: 'WATER_SUPPLY',
      mode: 'ASSISTED_HANDOFF',
      portal: 'Jana Sunani (Odisha)',
      ref: 'JSN-OD-2026-88504',
      lang: 'hi',
      orig: 'शहीद नगर वार्ड 34 मार्केट रोड पर पीने के पानी की पाइप लाइन टूटी हुई है और नल से गंदा बदबूदार पानी आ रहा है।',
      trans: 'On Market Road in Saheed Nagar Ward 34, the drinking water pipeline is broken and foul-smelling dirty water is coming from taps.',
      summary: 'Broken drinking water line and foul tap water reported at Market Road, Saheed Nagar Ward 34.',
      subject: 'Dirty foul-smelling tap water from damaged line in Saheed Nagar Ward 34',
      desc: 'On Market Road in Saheed Nagar Ward 34, the drinking water pipeline is broken and foul-smelling dirty water is coming from taps. Urgent testing and repair needed.',
      cat: 'Water Contamination & Leakage',
      sev: 'HIGH',
      status: 'ROUTED',
      dist: 'Bhubaneswar',
      ward: 'Ward 34 - Saheed Nagar',
      landmark: 'Saheed Nagar Market Road',
      lat: 20.2912,
      lng: 85.8449,
      consentAt: hoursAgo(30),
      slaDue: hoursFromNow(18),
      reminderAt: null,
      escLevel: 0,
      escAt: null,
      resolvedAt: null,
      createdAt: hoursAgo(30),
      updatedAt: hoursAgo(28)
    },
    {
      code: 'GF-OD-2026-0103',
      citizenId: subhashree,
      officerId: meenakshi,
      dept: 'PWD_ROADS',
      recDept: 'PWD_ROADS',
      mode: 'MOCK_AUTHORIZED',
      portal: 'Jana Sunani (Odisha)',
      ref: 'JSN-OD-2026-88619',
      lang: 'or',
      orig: 'ଖଣ୍ଡଗିରି ଛକ ସର୍ଭିସ୍ ରୋଡରେ ଡ୍ରେନ୍ ସ୍ଲାବ୍ ଭାଙ୍ଗି ଯାଇଛି ଏବଂ ବଡ଼ ଖାଲ ଯୋଗୁଁ ଦୁର୍ଘଟଣା ଘଟୁଛି।',
      trans: 'At Khandagiri Square service road, the storm drain slab has collapsed and a deep pothole is causing road accidents.',
      summary: 'Collapsed storm drain slab and deep pothole hazard on Khandagiri Square service road.',
      subject: 'Collapsed drain slab & deep pothole hazard at Khandagiri Square',
      desc: 'At Khandagiri Square service road, the storm drain slab has collapsed and a deep pothole is causing two-wheeler accidents during evening traffic.',
      cat: 'Road Damage & Drainage',
      sev: 'CRITICAL',
      status: 'IN_PROGRESS',
      dist: 'Bhubaneswar',
      ward: 'Ward 18 - Khandagiri',
      landmark: 'Khandagiri Square Service Road',
      lat: 20.2569,
      lng: 85.7792,
      consentAt: hoursAgo(21),
      slaDue: hoursFromNow(3),
      reminderAt: hoursAgo(2),
      escLevel: 0,
      escAt: null,
      resolvedAt: null,
      createdAt: hoursAgo(21),
      updatedAt: hoursAgo(2)
    },
    {
      code: 'GF-OD-2026-0104',
      citizenId: rajesh,
      officerId: null,
      dept: 'ELECTRICITY',
      recDept: 'ELECTRICITY',
      mode: 'ASSISTED_HANDOFF',
      portal: 'CPGRAMS (Central)',
      ref: null,
      lang: 'hi',
      orig: 'बादामबाड़ी बस स्टैंड के पास ट्रांसफार्मर में बार-बार स्पार्किंग हो रही है और शाम से बिजली गुल है।',
      trans: 'Near Badambadi Bus Stand, the transformer is sparking repeatedly and electricity has been out since evening.',
      summary: 'Repeated transformer sparking and prolonged power outage near Badambadi Bus Stand, Cuttack.',
      subject: 'Sparking transformer & power outage near Badambadi Bus Stand',
      desc: 'Near Badambadi Bus Stand, the distribution transformer is sparking repeatedly and electricity has been out since evening, posing fire safety risk.',
      cat: 'Power Outage & Electrical Hazard',
      sev: 'CRITICAL',
      status: 'PENDING',
      dist: 'Cuttack',
      ward: 'Ward 12 - Badambadi',
      landmark: 'Opposite Badambadi Bus Stand Gate 2',
      lat: 20.4601,
      lng: 85.8828,
      consentAt: hoursAgo(29),
      slaDue: hoursAgo(5),
      reminderAt: null,
      escLevel: 0,
      escAt: null,
      resolvedAt: null,
      createdAt: hoursAgo(29),
      updatedAt: hoursAgo(29)
    },
    {
      code: 'GF-OD-2026-0105',
      citizenId: ananya,
      officerId: prakash,
      dept: 'HEALTH_SANITATION',
      recDept: 'HEALTH_SANITATION',
      mode: 'MOCK_AUTHORIZED',
      portal: 'Jana Sunani (Odisha)',
      ref: 'JSN-OD-2026-87901',
      lang: 'en',
      orig: 'Municipal garbage bins behind Civil Township Dispensary have not been cleared for 5 days, causing stench and mosquito breeding.',
      trans: 'Municipal garbage bins behind Civil Township Dispensary have not been cleared for 5 days, causing stench and mosquito breeding.',
      summary: 'Five-day solid waste accumulation behind Civil Township Dispensary creating public health hazard.',
      subject: 'Uncollected waste accumulation behind Civil Township Dispensary',
      desc: 'Municipal garbage bins behind Civil Township Dispensary in Ward 07 have not been cleared for 5 days, causing foul odor and mosquito breeding near patient waiting area.',
      cat: 'Solid Waste & Sanitation',
      sev: 'MEDIUM',
      status: 'RESOLVED',
      dist: 'Rourkela',
      ward: 'Ward 07 - Civil Township',
      landmark: 'Behind Civil Township Dispensary',
      lat: 22.2271,
      lng: 84.8286,
      consentAt: hoursAgo(80),
      slaDue: hoursAgo(8),
      reminderAt: null,
      escLevel: 0,
      escAt: null,
      resolvedAt: hoursAgo(14),
      createdAt: hoursAgo(80),
      updatedAt: hoursAgo(14)
    },
    {
      code: 'GF-OD-2026-0106',
      citizenId: subhashree,
      officerId: prakash,
      dept: 'URBAN_TRANSPORT',
      recDept: 'URBAN_TRANSPORT',
      mode: 'MOCK_AUTHORIZED',
      portal: 'Jana Sunani (Odisha)',
      ref: 'JSN-OD-2026-88730',
      lang: 'or',
      orig: 'ରୂପାଲି ଛକରୁ ଶହୀଦ ନଗର ରାସ୍ତାରେ ଷ୍ଟ୍ରିଟ୍ ଲାଇଟ୍ ଜଳୁନାହିଁ, ରାତିରେ ଯାତାୟାତ ଅସୁରକ୍ଷିତ ହେଉଛି।',
      trans: 'Streetlights from Rupali Square to Saheed Nagar are non-functional, making night commuting unsafe.',
      summary: 'Non-functional streetlight corridor between Rupali Square and Saheed Nagar causing night safety hazard.',
      subject: 'Streetlights non-functional along Rupali Square to Saheed Nagar stretch',
      desc: 'Streetlights along the Janpath stretch from Rupali Square to Saheed Nagar have been off for 4 nights, creating unsafe conditions for pedestrians and commuters.',
      cat: 'Street Lighting & Traffic',
      sev: 'MEDIUM',
      status: 'ROUTED',
      dist: 'Bhubaneswar',
      ward: 'Ward 34 - Saheed Nagar',
      landmark: 'Janpath Rupali Square Stretch',
      lat: 20.2874,
      lng: 85.8421,
      consentAt: hoursAgo(20),
      slaDue: hoursFromNow(52),
      reminderAt: null,
      escLevel: 0,
      escAt: null,
      resolvedAt: null,
      createdAt: hoursAgo(20),
      updatedAt: hoursAgo(18)
    },
    {
      code: 'GF-OD-2026-0107',
      citizenId: rajesh,
      officerId: meenakshi,
      dept: 'ELECTRICITY',
      recDept: 'ELECTRICITY',
      mode: 'MOCK_AUTHORIZED',
      portal: 'CPGRAMS (Central)',
      ref: 'CPG-IND-2026-44120',
      lang: 'hi',
      orig: 'बादामबाड़ी वार्ड 12 में फीडर केबल से चिंगारी निकल रही है और वोल्टेज बहुत कम ज्यादा हो रहा है।',
      trans: 'In Badambadi Ward 12, feeder cables are sparking and voltage is fluctuating severely.',
      summary: 'Feeder cable sparking and severe voltage fluctuation reported in Badambadi Ward 12, Cuttack.',
      subject: 'Feeder cable sparking & voltage fluctuations in Badambadi Ward 12',
      desc: 'In Badambadi Ward 12 near the commercial lane, overhead feeder cables are sparking during peak load and severe voltage fluctuations are damaging appliances.',
      cat: 'Power Outage & Electrical Hazard',
      sev: 'HIGH',
      status: 'IN_PROGRESS',
      dist: 'Cuttack',
      ward: 'Ward 12 - Badambadi',
      landmark: 'Badambadi Commercial Feeder Lane',
      lat: 20.4614,
      lng: 85.8819,
      consentAt: hoursAgo(16),
      slaDue: hoursFromNow(32),
      reminderAt: null,
      escLevel: 0,
      escAt: null,
      resolvedAt: null,
      createdAt: hoursAgo(16),
      updatedAt: hoursAgo(10)
    },
    {
      code: 'GF-OD-2026-0108',
      citizenId: ananya,
      officerId: meenakshi,
      dept: 'PWD_ROADS',
      recDept: 'PWD_ROADS',
      mode: 'ASSISTED_HANDOFF',
      portal: 'CPGRAMS (Central)',
      ref: 'CPG-IND-2026-44205',
      lang: 'en',
      orig: 'Broken culvert and severe waterlogging at Ainthapali Chowk service lane blocking ambulance entry.',
      trans: 'Broken culvert and severe waterlogging at Ainthapali Chowk service lane blocking ambulance entry.',
      summary: 'Broken road culvert causing waterlogging and emergency vehicle obstruction at Ainthapali Chowk.',
      subject: 'Broken culvert & waterlogging blocking access at Ainthapali Chowk',
      desc: 'A damaged concrete culvert at Ainthapali Chowk service lane has caused continuous waterlogging, obstructing ambulance and school bus movement.',
      cat: 'Road Damage & Drainage',
      sev: 'HIGH',
      status: 'ROUTED',
      dist: 'Sambalpur',
      ward: 'Ward 04 - Ainthapali',
      landmark: 'Ainthapali Chowk Service Lane',
      lat: 21.4847,
      lng: 83.9921,
      consentAt: hoursAgo(22),
      slaDue: hoursFromNow(26),
      reminderAt: null,
      escLevel: 0,
      escAt: null,
      resolvedAt: null,
      createdAt: hoursAgo(22),
      updatedAt: hoursAgo(20)
    },
    {
      code: 'GF-OD-2026-0109',
      citizenId: subhashree,
      officerId: prakash,
      dept: 'WATER_SUPPLY',
      recDept: 'WATER_SUPPLY',
      mode: 'MOCK_AUTHORIZED',
      portal: 'Jana Sunani (Odisha)',
      ref: 'JSN-OD-2026-87110',
      lang: 'or',
      orig: 'ପଟିଆ ଫେଜ୍ ୨ରେ ସକାଳେ ପାଣି ପ୍ରେସର ବହୁତ କମ୍ ରହୁଛି, ଉପର ମହଲାକୁ ପାଣି ଉଠୁନାହିଁ।',
      trans: 'Morning water pressure in Patia Phase II is extremely low and water does not reach upper floors.',
      summary: 'Low morning municipal water pressure reported in Patia Phase II, Bhubaneswar.',
      subject: 'Low morning water supply pressure in Patia Phase II',
      desc: 'Morning water pressure in Patia Phase II (Ward 22) has been severely low since valve maintenance last week.',
      cat: 'Water Supply Pressure',
      sev: 'LOW',
      status: 'CLOSED',
      dist: 'Bhubaneswar',
      ward: 'Ward 22 - Patia',
      landmark: 'Patia Phase II Block C',
      lat: 20.3533,
      lng: 85.8266,
      consentAt: hoursAgo(140),
      slaDue: hoursAgo(20),
      reminderAt: null,
      escLevel: 0,
      escAt: null,
      resolvedAt: hoursAgo(48),
      createdAt: hoursAgo(140),
      updatedAt: hoursAgo(36)
    },
    {
      code: 'GF-OD-2026-0110',
      citizenId: rajesh,
      officerId: null,
      dept: 'HEALTH_SANITATION',
      recDept: 'HEALTH_SANITATION',
      mode: 'MOCK_AUTHORIZED',
      portal: 'Jana Sunani (Odisha)',
      ref: 'JSN-OD-2026-88910',
      lang: 'hi',
      orig: 'पुरी ग्रैंड रोड अस्पताल गली के पास नाला जाम होने से गंदा पानी सड़क पर बह रहा है।',
      trans: 'Near Puri Grand Road Hospital Lane, blocked drainage is causing wastewater to overflow onto the street.',
      summary: 'Blocked storm drain causing wastewater overflow near Puri Grand Road Hospital Lane.',
      subject: 'Blocked drain & wastewater overflow near Puri Hospital Lane',
      desc: 'Near Puri Grand Road Hospital Lane, a blocked municipal drain is overflowing onto the main pedestrian approach.',
      cat: 'Solid Waste & Sanitation',
      sev: 'HIGH',
      status: 'PENDING',
      dist: 'Puri',
      ward: 'Ward 09 - Grand Road',
      landmark: 'Grand Road Hospital Lane',
      lat: 19.8049,
      lng: 85.8261,
      consentAt: hoursAgo(10),
      slaDue: hoursFromNow(38),
      reminderAt: null,
      escLevel: 0,
      escAt: null,
      resolvedAt: null,
      createdAt: hoursAgo(10),
      updatedAt: hoursAgo(10)
    }
  ];

  const gIds = {};
  for (const g of grievances) {
    await pool.query(
      `INSERT INTO grievances (
        grievance_code, citizen_id, assigned_officer_id, department_code, recommended_department_code,
        submission_mode, official_portal_name, official_reference_id, source_language,
        original_text, translated_text, ai_summary, subject, description, category, severity, status,
        district, ward, landmark, latitude, longitude, consent_given, consent_timestamp,
        sla_due_at, sla_reminder_sent_at, escalation_level, escalated_at, resolved_at, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14, $15, $16, $17,
        $18, $19, $20, $21, $22, TRUE, $23,
        $24, $25, $26, $27, $28, $29, $30
      )
      ON CONFLICT (grievance_code) DO NOTHING`,
      [
        g.code, g.citizenId, g.officerId, g.dept, g.recDept,
        g.mode, g.portal, g.ref, g.lang,
        g.orig, g.trans, g.summary, g.subject, g.desc, g.cat, g.sev, g.status,
        g.dist, g.ward, g.landmark, g.lat, g.lng, g.consentAt,
        g.slaDue, g.reminderAt, g.escLevel, g.escAt, g.resolvedAt, g.createdAt, g.updatedAt
      ]
    );
    const { rows } = await pool.query('SELECT id FROM grievances WHERE grievance_code = $1', [g.code]);
    gIds[g.code] = rows[0].id;
  }

  const histories = [
    [gIds['GF-OD-2026-0101'], 'PENDING', subhashree, 'Subhashree Patra', 'CITIZEN', 'Submitted via Voice Assistant (Odia) -> Mock Authorized Portal (JSN-OD-2026-88412).', hoursAgo(56)],
    [gIds['GF-OD-2026-0101'], 'ROUTED', prakash, 'Prakash Narayan Das', 'OFFICER', 'Routed to Municipal Water Supply & WATCO field division.', hoursAgo(50)],
    [gIds['GF-OD-2026-0101'], 'ESCALATED', prakash, 'Prakash Narayan Das', 'OFFICER', 'Escalated to Additional District Magistrate after SLA threshold breach.', hoursAgo(6)],
    [gIds['GF-OD-2026-0102'], 'PENDING', rajesh, 'Rajesh Mohanty', 'CITIZEN', 'Prepared via Assisted Official Portal Hand-off (Hindi).', hoursAgo(30)],
    [gIds['GF-OD-2026-0102'], 'ROUTED', rajesh, 'Rajesh Mohanty', 'CITIZEN', 'Linked Official Jana Sunani Reference ID: JSN-OD-2026-88504.', hoursAgo(28)],
    [gIds['GF-OD-2026-0103'], 'PENDING', subhashree, 'Subhashree Patra', 'CITIZEN', 'Submitted via Mock Authorized Portal (JSN-OD-2026-88619).', hoursAgo(21)],
    [gIds['GF-OD-2026-0103'], 'IN_PROGRESS', meenakshi, 'Meenakshi Sahu', 'OFFICER', 'PWD maintenance crew dispatched with precast drain slab.', hoursAgo(2)],
    [gIds['GF-OD-2026-0104'], 'PENDING', rajesh, 'Rajesh Mohanty', 'CITIZEN', 'Assisted Hand-off brief generated for CPGRAMS. Awaiting official reference link.', hoursAgo(29)],
    [gIds['GF-OD-2026-0105'], 'PENDING', ananya, 'Ananya Behera', 'CITIZEN', 'Submitted via Mock Authorized Portal (JSN-OD-2026-87901).', hoursAgo(80)],
    [gIds['GF-OD-2026-0105'], 'RESOLVED', prakash, 'Prakash Narayan Das', 'OFFICER', 'Sanitation van cleared backlog and sprayed larvicide behind dispensary.', hoursAgo(14)],
    [gIds['GF-OD-2026-0109'], 'PENDING', subhashree, 'Subhashree Patra', 'CITIZEN', 'Submitted via Mock Authorized Portal (JSN-OD-2026-87110).', hoursAgo(140)],
    [gIds['GF-OD-2026-0109'], 'RESOLVED', prakash, 'Prakash Narayan Das', 'OFFICER', 'Main distribution valve calibrated; pressure restored.', hoursAgo(48)],
    [gIds['GF-OD-2026-0109'], 'CLOSED', subhashree, 'Subhashree Patra', 'CITIZEN', 'Citizen confirmed resolution with 4/5 rating.', hoursAgo(36)]
  ];

  for (const h of histories) {
    await pool.query(
      `INSERT INTO grievance_status_history (grievance_id, status, actor_id, actor_name, actor_role, note, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      h
    );
  }

  await pool.query(
    `INSERT INTO grievance_feedback (grievance_id, citizen_id, rating, comment, reopened, created_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [gIds['GF-OD-2026-0109'], subhashree, 4, 'Morning pressure is normal now after valve adjustment.', false, hoursAgo(36)]
  );

  await pool.query(
    `INSERT INTO sla_reminders (grievance_id, reminder_type, message, sent_to, created_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [gIds['GF-OD-2026-0101'], 'THRESHOLD_WARNING', 'SLA at 79% elapsed for GF-OD-2026-0101 (HIGH).', 'watco-grievance@odisha.gov.in', hoursAgo(18)]
  );
  await pool.query(
    `INSERT INTO sla_reminders (grievance_id, reminder_type, message, sent_to, created_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [gIds['GF-OD-2026-0103'], 'THRESHOLD_WARNING', 'SLA at 87% elapsed for GF-OD-2026-0103 (CRITICAL).', 'pwd-nodal@odisha.gov.in', hoursAgo(2)]
  );

  const audits = [
    [subhashree, 'Subhashree Patra', 'CITIZEN', 'GRIEVANCE_CREATED', 'GRIEVANCE', 'GF-OD-2026-0101', 'Created with explicit consent; language=or; mode=MOCK_AUTHORIZED; ref=JSN-OD-2026-88412', hoursAgo(56)],
    [prakash, 'Prakash Narayan Das', 'OFFICER', 'SLA_REMINDER_SENT', 'GRIEVANCE', 'GF-OD-2026-0101', 'Automated SLA warning triggered at 79% elapsed threshold.', hoursAgo(18)],
    [prakash, 'Prakash Narayan Das', 'OFFICER', 'GRIEVANCE_ESCALATED', 'GRIEVANCE', 'GF-OD-2026-0101', 'Escalated to Level 1 (Additional District Magistrate) due to SLA breach.', hoursAgo(6)],
    [rajesh, 'Rajesh Mohanty', 'CITIZEN', 'OFFICIAL_REF_LINKED', 'GRIEVANCE', 'GF-OD-2026-0102', 'Citizen linked official portal reference JSN-OD-2026-88504 (Jana Sunani Odisha).', hoursAgo(28)],
    [meenakshi, 'Meenakshi Sahu', 'OFFICER', 'STATUS_UPDATED', 'GRIEVANCE', 'GF-OD-2026-0103', 'Status transitioned PENDING -> IN_PROGRESS; field crew assigned.', hoursAgo(2)],
    [prakash, 'Prakash Narayan Das', 'OFFICER', 'STATUS_UPDATED', 'GRIEVANCE', 'GF-OD-2026-0105', 'Marked RESOLVED after sanitation clearance.', hoursAgo(14)]
  ];

  for (const a of audits) {
    await pool.query(
      `INSERT INTO audit_logs (actor_id, actor_name, actor_role, action, entity_type, entity_id, details, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      a
    );
  }
}
