import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { analyzeGrievanceInput } from '../services/aiService.js';
import { transcribeSpeech } from '../services/sttService.js';
import { findDuplicateCandidates } from '../services/duplicateService.js';

const router = express.Router();

router.post('/transcribe', authenticate, async (req, res, next) => {
  try {
    const { transcript = '', language = 'or', useSample = false } = req.body;
    const result = await transcribeSpeech({ transcript, language, useSample });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/analyze', authenticate, async (req, res, next) => {
  try {
    const {
      originalText,
      sourceLanguage = 'en',
      district = 'Bhubaneswar',
      ward = 'Ward 34 - Saheed Nagar',
      landmark = '',
      latitude = null,
      longitude = null
    } = req.body;

    if (!originalText || !originalText.trim()) {
      return res.status(400).json({ error: 'Grievance text or voice transcript is required for analysis.' });
    }

    const analysis = await analyzeGrievanceInput({
      originalText: originalText.trim(),
      sourceLanguage,
      district,
      ward,
      landmark
    });

    const nearbySimilar = await findDuplicateCandidates(
      {
        department_code: analysis.recommendedDepartmentCode,
        district,
        ward,
        latitude,
        longitude,
        translated_text: analysis.translatedText,
        subject: analysis.subject,
        description: analysis.translatedText
      },
      { limit: 3 }
    );

    res.json({
      ...analysis,
      potentialDuplicates: nearbySimilar
    });
  } catch (err) {
    next(err);
  }
});

export default router;
