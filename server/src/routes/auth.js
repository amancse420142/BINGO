import express from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db/index.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { logAudit } from '../services/auditService.js';

const router = express.Router();

router.get('/demo-accounts', (_req, res) => {
  res.json({
    accounts: [
      {
        name: 'Subhashree Patra',
        email: 'subhashree.patra@citizen.odisha.in',
        role: 'CITIZEN',
        district: 'Bhubaneswar',
        preferred_language: 'or'
      },
      {
        name: 'Rajesh Mohanty',
        email: 'rajesh.mohanty@citizen.odisha.in',
        role: 'CITIZEN',
        district: 'Cuttack',
        preferred_language: 'hi'
      },
      {
        name: 'Prakash Narayan Das',
        email: 'prakash.das@odisha.gov.in',
        role: 'OFFICER',
        department_code: 'WATER_SUPPLY',
        district: 'Bhubaneswar',
        preferred_language: 'en'
      },
      {
        name: 'Meenakshi Sahu',
        email: 'meenakshi.sahu@odisha.gov.in',
        role: 'OFFICER',
        department_code: 'PWD_ROADS',
        district: 'Cuttack',
        preferred_language: 'en'
      }
    ]
  });
});

router.post('/register', async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone = '',
      password,
      role = 'CITIZEN',
      department_code = null,
      district = 'Bhubaneswar',
      preferred_language = 'en'
    } = req.body;

    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({
        error: 'Name, valid email, and password (minimum 6 characters) are required.'
      });
    }

    const normalizedRole = role === 'OFFICER' ? 'OFFICER' : 'CITIZEN';
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await query(
      `INSERT INTO users (name, email, phone, password_hash, role, department_code, district, preferred_language)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, name, email, phone, role, department_code, district, preferred_language, created_at`,
      [
        name.trim(),
        normalizedEmail,
        phone.trim() || null,
        passwordHash,
        normalizedRole,
        normalizedRole === 'OFFICER' ? department_code || 'WATER_SUPPLY' : null,
        district,
        preferred_language
      ]
    );

    const user = rows[0];
    const token = signToken(user);

    await logAudit(null, {
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'USER_REGISTERED',
      entityType: 'USER',
      entityId: user.email,
      details: `Registered ${user.role} account in ${user.district}`
    });

    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const { rows } = await query('SELECT * FROM users WHERE email = $1', [normalizedEmail]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const userRecord = rows[0];
    const valid = await bcrypt.compare(password, userRecord.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      phone: userRecord.phone,
      role: userRecord.role,
      department_code: userRecord.department_code,
      district: userRecord.district,
      preferred_language: userRecord.preferred_language
    };
    const token = signToken(user);

    await logAudit(null, {
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'USER_SIGNED_IN',
      entityType: 'USER',
      entityId: user.email,
      details: `Authenticated via JWT (${user.role})`
    });

    res.json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

export default router;
