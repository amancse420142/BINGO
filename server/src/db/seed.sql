-- GrievanceFlow Realistic Civic Seed Data (Odisha Pilot)

INSERT INTO departments (code, name, portal_target, jurisdiction, contact_email, escalation_authority) VALUES
  ('WATER_SUPPLY', 'Municipal Water Supply & WATCO', 'Jana Sunani (Odisha) / WATCO', 'Urban Municipal Corporations', 'watco-grievance@odisha.gov.in', 'Chief Engineer, WATCO'),
  ('PWD_ROADS', 'Public Works & Urban Roads', 'Jana Sunani (Odisha) / Works Dept', 'State Highways & Municipal Roads', 'pwd-nodal@odisha.gov.in', 'Superintending Engineer, PWD'),
  ('ELECTRICITY', 'Electricity Distribution (TPCODL / WESCO)', 'CPGRAMS / Energy Dept', 'Power Distribution Circles', 'energy-grievance@odisha.gov.in', 'GM Operations, Discom'),
  ('HEALTH_SANITATION', 'Public Health & Municipal Sanitation', 'Jana Sunani (Odisha) / H&UD', 'Municipal Health & Waste Wings', 'sanitation-hud@odisha.gov.in', 'Municipal Health Officer'),
  ('URBAN_TRANSPORT', 'Urban Transport & Street Lighting', 'Jana Sunani (Odisha) / BMC', 'Smart City & Municipal Corridors', 'lighting-bmc@odisha.gov.in', 'Additional Commissioner, BMC'),
  ('REVENUE_CIVIC', 'Civic Certificates & Revenue Services', 'CPGRAMS / Revenue Dept', 'Tehsil & District Collectorate', 'revenue-help@odisha.gov.in', 'Additional District Magistrate')
ON CONFLICT (code) DO NOTHING;

INSERT INTO sla_policies (severity, response_hours, resolution_hours, reminder_threshold_pct, escalation_level, auto_escalate_on_breach) VALUES
  ('CRITICAL', 4, 24, 70, 'District Collector / Nodal Commissioner', TRUE),
  ('HIGH', 12, 48, 75, 'Additional District Magistrate', TRUE),
  ('MEDIUM', 24, 72, 80, 'Department Executive Engineer', FALSE),
  ('LOW', 48, 120, 80, 'Ward Nodal Officer', FALSE)
ON CONFLICT (severity) DO NOTHING;

INSERT INTO users (name, email, phone, password_hash, role, department_code, district, preferred_language) VALUES
  ('Subhashree Patra', 'subhashree.patra@citizen.odisha.in', '+91-94371-22104', '__DEMO_PASSWORD_HASH__', 'CITIZEN', NULL, 'Bhubaneswar', 'or'),
  ('Rajesh Mohanty', 'rajesh.mohanty@citizen.odisha.in', '+91-94382-55910', '__DEMO_PASSWORD_HASH__', 'CITIZEN', NULL, 'Cuttack', 'hi'),
  ('Ananya Behera', 'ananya.behera@citizen.odisha.in', '+91-94375-88321', '__DEMO_PASSWORD_HASH__', 'CITIZEN', NULL, 'Rourkela', 'en'),
  ('Prakash Narayan Das', 'prakash.das@odisha.gov.in', '+91-94370-10012', '__DEMO_PASSWORD_HASH__', 'OFFICER', 'WATER_SUPPLY', 'Bhubaneswar', 'en'),
  ('Meenakshi Sahu', 'meenakshi.sahu@odisha.gov.in', '+91-94370-10045', '__DEMO_PASSWORD_HASH__', 'OFFICER', 'PWD_ROADS', 'Cuttack', 'en')
ON CONFLICT (email) DO NOTHING;

INSERT INTO grievances (
  grievance_code, citizen_id, assigned_officer_id, department_code, recommended_department_code,
  submission_mode, official_portal_name, official_reference_id, source_language,
  original_text, translated_text, ai_summary, subject, description, category, severity, status,
  district, ward, landmark, latitude, longitude, consent_given, consent_timestamp,
  sla_due_at, sla_reminder_sent_at, escalation_level, escalated_at, resolved_at, created_at, updated_at
) VALUES
(
  'GF-OD-2026-0101',
  (SELECT id FROM users WHERE email = 'subhashree.patra@citizen.odisha.in'),
  (SELECT id FROM users WHERE email = 'prakash.das@odisha.gov.in'),
  'WATER_SUPPLY', 'WATER_SUPPLY',
  'MOCK_AUTHORIZED', 'Jana Sunani (Odisha)', 'JSN-OD-2026-88412', 'or',
  'ଶହୀଦ ନଗର ୱାର୍ଡ ୩୪ରେ ଗତ ୩ ଦିନ ଧରି ପାଣି ପାଇପ୍ ଫାଟି ମଇଳା ପାଣି ଆସୁଛି। ପିଇବା ପାଣି ପାଇଁ ବହୁତ ଅସୁବିଧା ହେଉଛି।',
  'For the past 3 days in Saheed Nagar Ward 34, a broken water pipeline has been supplying contaminated dirty water. Residents are facing severe difficulty getting safe drinking water.',
  'Contaminated drinking water supply due to burst distribution main in Saheed Nagar Ward 34 for 3 consecutive days.',
  'Burst pipeline causing contaminated drinking water in Saheed Nagar Ward 34',
  'For the past 3 days in Saheed Nagar Ward 34, a broken water pipeline has been supplying contaminated dirty water. Immediate pipeline isolation and repair requested.',
  'Water Contamination & Leakage', 'HIGH', 'ESCALATED',
  'Bhubaneswar', 'Ward 34 - Saheed Nagar', 'Near Saheed Nagar Main Market Gate', 20.2906, 85.8442, TRUE, CURRENT_TIMESTAMP - INTERVAL '56 hours',
  CURRENT_TIMESTAMP - INTERVAL '8 hours', CURRENT_TIMESTAMP - INTERVAL '18 hours', 1, CURRENT_TIMESTAMP - INTERVAL '6 hours', NULL,
  CURRENT_TIMESTAMP - INTERVAL '56 hours', CURRENT_TIMESTAMP - INTERVAL '6 hours'
),
(
  'GF-OD-2026-0102',
  (SELECT id FROM users WHERE email = 'rajesh.mohanty@citizen.odisha.in'),
  (SELECT id FROM users WHERE email = 'prakash.das@odisha.gov.in'),
  'WATER_SUPPLY', 'WATER_SUPPLY',
  'ASSISTED_HANDOFF', 'Jana Sunani (Odisha)', 'JSN-OD-2026-88504', 'hi',
  'शहीद नगर वार्ड 34 मार्केट रोड पर पीने के पानी की पाइप लाइन टूटी हुई है और नल से गंदा बदबूदार पानी आ रहा है।',
  'On Market Road in Saheed Nagar Ward 34, the drinking water pipeline is broken and foul-smelling dirty water is coming from taps.',
  'Broken drinking water line and foul tap water reported at Market Road, Saheed Nagar Ward 34.',
  'Dirty foul-smelling tap water from damaged line in Saheed Nagar Ward 34',
  'On Market Road in Saheed Nagar Ward 34, the drinking water pipeline is broken and foul-smelling dirty water is coming from taps. Urgent testing and repair needed.',
  'Water Contamination & Leakage', 'HIGH', 'ROUTED',
  'Bhubaneswar', 'Ward 34 - Saheed Nagar', 'Saheed Nagar Market Road', 20.2912, 85.8449, TRUE, CURRENT_TIMESTAMP - INTERVAL '30 hours',
  CURRENT_TIMESTAMP + INTERVAL '18 hours', NULL, 0, NULL, NULL,
  CURRENT_TIMESTAMP - INTERVAL '30 hours', CURRENT_TIMESTAMP - INTERVAL '28 hours'
),
(
  'GF-OD-2026-0103',
  (SELECT id FROM users WHERE email = 'subhashree.patra@citizen.odisha.in'),
  (SELECT id FROM users WHERE email = 'meenakshi.sahu@odisha.gov.in'),
  'PWD_ROADS', 'PWD_ROADS',
  'MOCK_AUTHORIZED', 'Jana Sunani (Odisha)', 'JSN-OD-2026-88619', 'or',
  'ଖଣ୍ଡଗିରି ଛକ ସର୍ଭିସ୍ ରୋଡରେ ଡ୍ରେନ୍ ସ୍ଲାବ୍ ଭାଙ୍ଗି ଯାଇଛି ଏବଂ ବଡ଼ ଖାଲ ଯୋଗୁଁ ଦୁର୍ଘଟଣା ଘଟୁଛି।',
  'At Khandagiri Square service road, the storm drain slab has collapsed and a deep pothole is causing road accidents.',
  'Collapsed storm drain slab and deep pothole hazard on Khandagiri Square service road.',
  'Collapsed drain slab & deep pothole hazard at Khandagiri Square',
  'At Khandagiri Square service road, the storm drain slab has collapsed and a deep pothole is causing two-wheeler accidents during evening traffic.',
  'Road Damage & Drainage', 'CRITICAL', 'IN_PROGRESS',
  'Bhubaneswar', 'Ward 18 - Khandagiri', 'Khandagiri Square Service Road', 20.2569, 85.7792, TRUE, CURRENT_TIMESTAMP - INTERVAL '21 hours',
  CURRENT_TIMESTAMP + INTERVAL '3 hours', CURRENT_TIMESTAMP - INTERVAL '2 hours', 0, NULL, NULL,
  CURRENT_TIMESTAMP - INTERVAL '21 hours', CURRENT_TIMESTAMP - INTERVAL '2 hours'
),
(
  'GF-OD-2026-0104',
  (SELECT id FROM users WHERE email = 'rajesh.mohanty@citizen.odisha.in'),
  NULL,
  'ELECTRICITY', 'ELECTRICITY',
  'ASSISTED_HANDOFF', 'CPGRAMS (Central)', NULL, 'hi',
  'बादामबाड़ी बस स्टैंड के पास ट्रांसफार्मर में बार-बार स्पार्किंग हो रही है और शाम से बिजली गुल है।',
  'Near Badambadi Bus Stand, the transformer is sparking repeatedly and electricity has been out since evening.',
  'Repeated transformer sparking and prolonged power outage near Badambadi Bus Stand, Cuttack.',
  'Sparking transformer & power outage near Badambadi Bus Stand',
  'Near Badambadi Bus Stand, the distribution transformer is sparking repeatedly and electricity has been out since evening, posing fire safety risk.',
  'Power Outage & Electrical Hazard', 'CRITICAL', 'PENDING',
  'Cuttack', 'Ward 12 - Badambadi', 'Opposite Badambadi Bus Stand Gate 2', 20.4601, 85.8828, TRUE, CURRENT_TIMESTAMP - INTERVAL '29 hours',
  CURRENT_TIMESTAMP - INTERVAL '5 hours', NULL, 0, NULL, NULL,
  CURRENT_TIMESTAMP - INTERVAL '29 hours', CURRENT_TIMESTAMP - INTERVAL '29 hours'
),
(
  'GF-OD-2026-0105',
  (SELECT id FROM users WHERE email = 'ananya.behera@citizen.odisha.in'),
  (SELECT id FROM users WHERE email = 'prakash.das@odisha.gov.in'),
  'HEALTH_SANITATION', 'HEALTH_SANITATION',
  'MOCK_AUTHORIZED', 'Jana Sunani (Odisha)', 'JSN-OD-2026-87901', 'en',
  'Municipal garbage bins behind Civil Township Dispensary have not been cleared for 5 days, causing stench and mosquito breeding.',
  'Municipal garbage bins behind Civil Township Dispensary have not been cleared for 5 days, causing stench and mosquito breeding.',
  'Five-day solid waste accumulation behind Civil Township Dispensary creating public health hazard.',
  'Uncollected waste accumulation behind Civil Township Dispensary',
  'Municipal garbage bins behind Civil Township Dispensary in Ward 07 have not been cleared for 5 days, causing foul odor and mosquito breeding near patient waiting area.',
  'Solid Waste & Sanitation', 'MEDIUM', 'RESOLVED',
  'Rourkela', 'Ward 07 - Civil Township', 'Behind Civil Township Dispensary', 22.2271, 84.8286, TRUE, CURRENT_TIMESTAMP - INTERVAL '80 hours',
  CURRENT_TIMESTAMP - INTERVAL '8 hours', NULL, 0, NULL, CURRENT_TIMESTAMP - INTERVAL '14 hours',
  CURRENT_TIMESTAMP - INTERVAL '80 hours', CURRENT_TIMESTAMP - INTERVAL '14 hours'
),
(
  'GF-OD-2026-0106',
  (SELECT id FROM users WHERE email = 'subhashree.patra@citizen.odisha.in'),
  (SELECT id FROM users WHERE email = 'prakash.das@odisha.gov.in'),
  'URBAN_TRANSPORT', 'URBAN_TRANSPORT',
  'MOCK_AUTHORIZED', 'Jana Sunani (Odisha)', 'JSN-OD-2026-88730', 'or',
  'ରୂପାଲି ଛକରୁ ଶହୀଦ ନଗର ରାସ୍ତାରେ ଷ୍ଟ୍ରିଟ୍ ଲାଇଟ୍ ଜଳୁନାହିଁ, ରାତିରେ ଯାତାୟାତ ଅସୁରକ୍ଷିତ ହେଉଛି।',
  'Streetlights from Rupali Square to Saheed Nagar are non-functional, making night commuting unsafe.',
  'Non-functional streetlight corridor between Rupali Square and Saheed Nagar causing night safety hazard.',
  'Streetlights non-functional along Rupali Square to Saheed Nagar stretch',
  'Streetlights along the Janpath stretch from Rupali Square to Saheed Nagar have been off for 4 nights, creating unsafe conditions for pedestrians and commuters.',
  'Street Lighting & Traffic', 'MEDIUM', 'ROUTED',
  'Bhubaneswar', 'Ward 34 - Saheed Nagar', 'Janpath Rupali Square Stretch', 20.2874, 85.8421, TRUE, CURRENT_TIMESTAMP - INTERVAL '20 hours',
  CURRENT_TIMESTAMP + INTERVAL '52 hours', NULL, 0, NULL, NULL,
  CURRENT_TIMESTAMP - INTERVAL '20 hours', CURRENT_TIMESTAMP - INTERVAL '18 hours'
),
(
  'GF-OD-2026-0107',
  (SELECT id FROM users WHERE email = 'rajesh.mohanty@citizen.odisha.in'),
  (SELECT id FROM users WHERE email = 'meenakshi.sahu@odisha.gov.in'),
  'ELECTRICITY', 'ELECTRICITY',
  'MOCK_AUTHORIZED', 'CPGRAMS (Central)', 'CPG-IND-2026-44120', 'hi',
  'बादामबाड़ी वार्ड 12 में फीडर केबल से चिंगारी निकल रही है और वोल्टेज बहुत कम ज्यादा हो रहा है।',
  'In Badambadi Ward 12, feeder cables are sparking and voltage is fluctuating severely.',
  'Feeder cable sparking and severe voltage fluctuation reported in Badambadi Ward 12, Cuttack.',
  'Feeder cable sparking & voltage fluctuations in Badambadi Ward 12',
  'In Badambadi Ward 12 near the commercial lane, overhead feeder cables are sparking during peak load and severe voltage fluctuations are damaging appliances.',
  'Power Outage & Electrical Hazard', 'HIGH', 'IN_PROGRESS',
  'Cuttack', 'Ward 12 - Badambadi', 'Badambadi Commercial Feeder Lane', 20.4614, 85.8819, TRUE, CURRENT_TIMESTAMP - INTERVAL '16 hours',
  CURRENT_TIMESTAMP + INTERVAL '32 hours', NULL, 0, NULL, NULL,
  CURRENT_TIMESTAMP - INTERVAL '16 hours', CURRENT_TIMESTAMP - INTERVAL '10 hours'
),
(
  'GF-OD-2026-0108',
  (SELECT id FROM users WHERE email = 'ananya.behera@citizen.odisha.in'),
  (SELECT id FROM users WHERE email = 'meenakshi.sahu@odisha.gov.in'),
  'PWD_ROADS', 'PWD_ROADS',
  'ASSISTED_HANDOFF', 'CPGRAMS (Central)', 'CPG-IND-2026-44205', 'en',
  'Broken culvert and severe waterlogging at Ainthapali Chowk service lane blocking ambulance entry.',
  'Broken culvert and severe waterlogging at Ainthapali Chowk service lane blocking ambulance entry.',
  'Broken road culvert causing waterlogging and emergency vehicle obstruction at Ainthapali Chowk.',
  'Broken culvert & waterlogging blocking access at Ainthapali Chowk',
  'A damaged concrete culvert at Ainthapali Chowk service lane has caused continuous waterlogging, obstructing ambulance and school bus movement.',
  'Road Damage & Drainage', 'HIGH', 'ROUTED',
  'Sambalpur', 'Ward 04 - Ainthapali', 'Ainthapali Chowk Service Lane', 21.4847, 83.9921, TRUE, CURRENT_TIMESTAMP - INTERVAL '22 hours',
  CURRENT_TIMESTAMP + INTERVAL '26 hours', NULL, 0, NULL, NULL,
  CURRENT_TIMESTAMP - INTERVAL '22 hours', CURRENT_TIMESTAMP - INTERVAL '20 hours'
),
(
  'GF-OD-2026-0109',
  (SELECT id FROM users WHERE email = 'subhashree.patra@citizen.odisha.in'),
  (SELECT id FROM users WHERE email = 'prakash.das@odisha.gov.in'),
  'WATER_SUPPLY', 'WATER_SUPPLY',
  'MOCK_AUTHORIZED', 'Jana Sunani (Odisha)', 'JSN-OD-2026-87110', 'or',
  'ପଟିଆ ଫେଜ୍ ୨ରେ ସକାଳେ ପାଣି ପ୍ରେସର ବହୁତ କମ୍ ରହୁଛି, ଉପର ମହଲାକୁ ପାଣି ଉଠୁନାହିଁ।',
  'Morning water pressure in Patia Phase II is extremely low and water does not reach upper floors.',
  'Low morning municipal water pressure reported in Patia Phase II, Bhubaneswar.',
  'Low morning water supply pressure in Patia Phase II',
  'Morning water pressure in Patia Phase II (Ward 22) has been severely low since valve maintenance last week.',
  'Water Supply Pressure', 'LOW', 'CLOSED',
  'Bhubaneswar', 'Ward 22 - Patia', 'Patia Phase II Block C', 20.3533, 85.8266, TRUE, CURRENT_TIMESTAMP - INTERVAL '140 hours',
  CURRENT_TIMESTAMP - INTERVAL '20 hours', NULL, 0, NULL, CURRENT_TIMESTAMP - INTERVAL '48 hours',
  CURRENT_TIMESTAMP - INTERVAL '140 hours', CURRENT_TIMESTAMP - INTERVAL '36 hours'
),
(
  'GF-OD-2026-0110',
  (SELECT id FROM users WHERE email = 'rajesh.mohanty@citizen.odisha.in'),
  NULL,
  'HEALTH_SANITATION', 'HEALTH_SANITATION',
  'MOCK_AUTHORIZED', 'Jana Sunani (Odisha)', 'JSN-OD-2026-88910', 'hi',
  'पुरी ग्रैंड रोड अस्पताल गली के पास नाला जाम होने से गंदा पानी सड़क पर बह रहा है।',
  'Near Puri Grand Road Hospital Lane, blocked drainage is causing wastewater to overflow onto the street.',
  'Blocked storm drain causing wastewater overflow near Puri Grand Road Hospital Lane.',
  'Blocked drain & wastewater overflow near Puri Hospital Lane',
  'Near Puri Grand Road Hospital Lane, a blocked municipal drain is overflowing onto the main pedestrian approach.',
  'Solid Waste & Sanitation', 'HIGH', 'PENDING',
  'Puri', 'Ward 09 - Grand Road', 'Grand Road Hospital Lane', 19.8049, 85.8261, TRUE, CURRENT_TIMESTAMP - INTERVAL '10 hours',
  CURRENT_TIMESTAMP + INTERVAL '38 hours', NULL, 0, NULL, NULL,
  CURRENT_TIMESTAMP - INTERVAL '10 hours', CURRENT_TIMESTAMP - INTERVAL '10 hours'
)
ON CONFLICT (grievance_code) DO NOTHING;

INSERT INTO grievance_status_history (grievance_id, status, actor_id, actor_name, actor_role, note, created_at) VALUES
  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0101'), 'PENDING', (SELECT id FROM users WHERE email = 'subhashree.patra@citizen.odisha.in'), 'Subhashree Patra', 'CITIZEN', 'Submitted via Voice Assistant (Odia) -> Mock Authorized Portal (JSN-OD-2026-88412).', CURRENT_TIMESTAMP - INTERVAL '56 hours'),
  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0101'), 'ROUTED', (SELECT id FROM users WHERE email = 'prakash.das@odisha.gov.in'), 'Prakash Narayan Das', 'OFFICER', 'Routed to Municipal Water Supply & WATCO field division.', CURRENT_TIMESTAMP - INTERVAL '50 hours'),
  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0101'), 'ESCALATED', (SELECT id FROM users WHERE email = 'prakash.das@odisha.gov.in'), 'Prakash Narayan Das', 'OFFICER', 'Escalated to Additional District Magistrate after SLA threshold breach.', CURRENT_TIMESTAMP - INTERVAL '6 hours'),

  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0102'), 'PENDING', (SELECT id FROM users WHERE email = 'rajesh.mohanty@citizen.odisha.in'), 'Rajesh Mohanty', 'CITIZEN', 'Prepared via Assisted Official Portal Hand-off (Hindi).', CURRENT_TIMESTAMP - INTERVAL '30 hours'),
  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0102'), 'ROUTED', (SELECT id FROM users WHERE email = 'rajesh.mohanty@citizen.odisha.in'), 'Rajesh Mohanty', 'CITIZEN', 'Linked Official Jana Sunani Reference ID: JSN-OD-2026-88504.', CURRENT_TIMESTAMP - INTERVAL '28 hours'),

  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0103'), 'PENDING', (SELECT id FROM users WHERE email = 'subhashree.patra@citizen.odisha.in'), 'Subhashree Patra', 'CITIZEN', 'Submitted via Mock Authorized Portal (JSN-OD-2026-88619).', CURRENT_TIMESTAMP - INTERVAL '21 hours'),
  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0103'), 'IN_PROGRESS', (SELECT id FROM users WHERE email = 'meenakshi.sahu@odisha.gov.in'), 'Meenakshi Sahu', 'OFFICER', 'PWD maintenance crew dispatched with precast drain slab.', CURRENT_TIMESTAMP - INTERVAL '2 hours'),

  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0104'), 'PENDING', (SELECT id FROM users WHERE email = 'rajesh.mohanty@citizen.odisha.in'), 'Rajesh Mohanty', 'CITIZEN', 'Assisted Hand-off brief generated for CPGRAMS. Awaiting official reference link.', CURRENT_TIMESTAMP - INTERVAL '29 hours'),

  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0105'), 'PENDING', (SELECT id FROM users WHERE email = 'ananya.behera@citizen.odisha.in'), 'Ananya Behera', 'CITIZEN', 'Submitted via Mock Authorized Portal (JSN-OD-2026-87901).', CURRENT_TIMESTAMP - INTERVAL '80 hours'),
  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0105'), 'RESOLVED', (SELECT id FROM users WHERE email = 'prakash.das@odisha.gov.in'), 'Prakash Narayan Das', 'OFFICER', 'Sanitation van cleared backlog and sprayed larvicide behind dispensary.', CURRENT_TIMESTAMP - INTERVAL '14 hours'),

  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0109'), 'PENDING', (SELECT id FROM users WHERE email = 'subhashree.patra@citizen.odisha.in'), 'Subhashree Patra', 'CITIZEN', 'Submitted via Mock Authorized Portal (JSN-OD-2026-87110).', CURRENT_TIMESTAMP - INTERVAL '140 hours'),
  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0109'), 'RESOLVED', (SELECT id FROM users WHERE email = 'prakash.das@odisha.gov.in'), 'Prakash Narayan Das', 'OFFICER', 'Main distribution valve calibrated; pressure restored.', CURRENT_TIMESTAMP - INTERVAL '48 hours'),
  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0109'), 'CLOSED', (SELECT id FROM users WHERE email = 'subhashree.patra@citizen.odisha.in'), 'Subhashree Patra', 'CITIZEN', 'Citizen confirmed resolution with 4/5 rating.', CURRENT_TIMESTAMP - INTERVAL '36 hours');

INSERT INTO grievance_feedback (grievance_id, citizen_id, rating, comment, reopened, created_at) VALUES
  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0109'), (SELECT id FROM users WHERE email = 'subhashree.patra@citizen.odisha.in'), 4, 'Morning pressure is normal now after valve adjustment.', FALSE, CURRENT_TIMESTAMP - INTERVAL '36 hours');

INSERT INTO sla_reminders (grievance_id, reminder_type, message, sent_to, created_at) VALUES
  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0101'), 'THRESHOLD_WARNING', 'SLA at 79% elapsed for GF-OD-2026-0101 (HIGH).', 'watco-grievance@odisha.gov.in', CURRENT_TIMESTAMP - INTERVAL '18 hours'),
  ((SELECT id FROM grievances WHERE grievance_code = 'GF-OD-2026-0103'), 'THRESHOLD_WARNING', 'SLA at 87% elapsed for GF-OD-2026-0103 (CRITICAL).', 'pwd-nodal@odisha.gov.in', CURRENT_TIMESTAMP - INTERVAL '2 hours');

INSERT INTO audit_logs (actor_id, actor_name, actor_role, action, entity_type, entity_id, details, created_at) VALUES
  ((SELECT id FROM users WHERE email = 'subhashree.patra@citizen.odisha.in'), 'Subhashree Patra', 'CITIZEN', 'GRIEVANCE_CREATED', 'GRIEVANCE', 'GF-OD-2026-0101', 'Created with explicit consent; language=or; mode=MOCK_AUTHORIZED; ref=JSN-OD-2026-88412', CURRENT_TIMESTAMP - INTERVAL '56 hours'),
  ((SELECT id FROM users WHERE email = 'prakash.das@odisha.gov.in'), 'Prakash Narayan Das', 'OFFICER', 'SLA_REMINDER_SENT', 'GRIEVANCE', 'GF-OD-2026-0101', 'Automated SLA warning triggered at 79% elapsed threshold.', CURRENT_TIMESTAMP - INTERVAL '18 hours'),
  ((SELECT id FROM users WHERE email = 'prakash.das@odisha.gov.in'), 'Prakash Narayan Das', 'OFFICER', 'GRIEVANCE_ESCALATED', 'GRIEVANCE', 'GF-OD-2026-0101', 'Escalated to Level 1 (Additional District Magistrate) due to SLA breach.', CURRENT_TIMESTAMP - INTERVAL '6 hours'),
  ((SELECT id FROM users WHERE email = 'rajesh.mohanty@citizen.odisha.in'), 'Rajesh Mohanty', 'CITIZEN', 'OFFICIAL_REF_LINKED', 'GRIEVANCE', 'GF-OD-2026-0102', 'Citizen linked official portal reference JSN-OD-2026-88504 (Jana Sunani Odisha).', CURRENT_TIMESTAMP - INTERVAL '28 hours'),
  ((SELECT id FROM users WHERE email = 'meenakshi.sahu@odisha.gov.in'), 'Meenakshi Sahu', 'OFFICER', 'STATUS_UPDATED', 'GRIEVANCE', 'GF-OD-2026-0103', 'Status transitioned PENDING -> IN_PROGRESS; field crew assigned.', CURRENT_TIMESTAMP - INTERVAL '2 hours'),
  ((SELECT id FROM users WHERE email = 'prakash.das@odisha.gov.in'), 'Prakash Narayan Das', 'OFFICER', 'STATUS_UPDATED', 'GRIEVANCE', 'GF-OD-2026-0105', 'Marked RESOLVED after sanitation clearance.', CURRENT_TIMESTAMP - INTERVAL '14 hours');
