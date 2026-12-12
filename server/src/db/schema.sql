-- GrievanceFlow PostgreSQL Schema
-- Compatible with PostgreSQL 14+ and pg-mem in-memory demo runtime

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  phone VARCHAR(24),
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('CITIZEN', 'OFFICER')),
  department_code VARCHAR(40),
  district VARCHAR(80),
  preferred_language VARCHAR(16) NOT NULL DEFAULT 'en',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS departments (
  code VARCHAR(40) PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  portal_target VARCHAR(120) NOT NULL,
  jurisdiction VARCHAR(120) NOT NULL,
  contact_email VARCHAR(160) NOT NULL,
  escalation_authority VARCHAR(140) NOT NULL
);

CREATE TABLE IF NOT EXISTS sla_policies (
  id SERIAL PRIMARY KEY,
  severity VARCHAR(20) UNIQUE NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
  response_hours INTEGER NOT NULL,
  resolution_hours INTEGER NOT NULL,
  reminder_threshold_pct INTEGER NOT NULL DEFAULT 75,
  escalation_level VARCHAR(80) NOT NULL,
  auto_escalate_on_breach BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS grievances (
  id SERIAL PRIMARY KEY,
  grievance_code VARCHAR(40) UNIQUE NOT NULL,
  citizen_id INTEGER NOT NULL REFERENCES users(id),
  assigned_officer_id INTEGER REFERENCES users(id),
  department_code VARCHAR(40) NOT NULL REFERENCES departments(code),
  recommended_department_code VARCHAR(40) NOT NULL,
  submission_mode VARCHAR(32) NOT NULL CHECK (submission_mode IN ('MOCK_AUTHORIZED', 'ASSISTED_HANDOFF')),
  official_portal_name VARCHAR(80) NOT NULL,
  official_reference_id VARCHAR(80),
  source_language VARCHAR(24) NOT NULL DEFAULT 'en',
  original_text TEXT NOT NULL,
  translated_text TEXT NOT NULL,
  ai_summary TEXT NOT NULL,
  subject VARCHAR(220) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(64) NOT NULL,
  severity VARCHAR(20) NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
  status VARCHAR(24) NOT NULL CHECK (status IN ('PENDING', 'ROUTED', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED', 'REOPENED')),
  district VARCHAR(80) NOT NULL,
  ward VARCHAR(100) NOT NULL,
  landmark VARCHAR(200),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  consent_given BOOLEAN NOT NULL DEFAULT TRUE,
  consent_timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sla_due_at TIMESTAMP NOT NULL,
  sla_reminder_sent_at TIMESTAMP,
  escalation_level INTEGER NOT NULL DEFAULT 0,
  escalated_at TIMESTAMP,
  resolved_at TIMESTAMP,
  duplicate_of_id INTEGER REFERENCES grievances(id),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS grievance_status_history (
  id SERIAL PRIMARY KEY,
  grievance_id INTEGER NOT NULL REFERENCES grievances(id) ON DELETE CASCADE,
  status VARCHAR(24) NOT NULL,
  actor_id INTEGER REFERENCES users(id),
  actor_name VARCHAR(120) NOT NULL,
  actor_role VARCHAR(24) NOT NULL,
  note TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sla_reminders (
  id SERIAL PRIMARY KEY,
  grievance_id INTEGER NOT NULL REFERENCES grievances(id) ON DELETE CASCADE,
  reminder_type VARCHAR(32) NOT NULL,
  message TEXT NOT NULL,
  sent_to VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS grievance_feedback (
  id SERIAL PRIMARY KEY,
  grievance_id INTEGER NOT NULL REFERENCES grievances(id) ON DELETE CASCADE,
  citizen_id INTEGER NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  reopened BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  actor_id INTEGER REFERENCES users(id),
  actor_name VARCHAR(120) NOT NULL,
  actor_role VARCHAR(24) NOT NULL,
  action VARCHAR(64) NOT NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_id VARCHAR(64) NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_grievances_citizen_id ON grievances(citizen_id);
CREATE INDEX IF NOT EXISTS idx_grievances_status ON grievances(status);
CREATE INDEX IF NOT EXISTS idx_grievances_dept ON grievances(department_code);
CREATE INDEX IF NOT EXISTS idx_grievances_district_ward ON grievances(district, ward);
CREATE INDEX IF NOT EXISTS idx_grievance_history_gid ON grievance_status_history(grievance_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
