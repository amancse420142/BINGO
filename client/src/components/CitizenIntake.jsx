import React, { useMemo, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  ArrowRight,
  Copy,
  Check,
  ExternalLink,
  AlertTriangle,
  FileCheck2
} from 'lucide-react';
import { api } from '../api/client';
import { LANGUAGES, ODISHA_LOCATIONS } from '../data/locations';
import { CivicMap } from './CivicMap';
import { SeverityBadge } from './StatusBadge';

export function CitizenIntake({ user, departments, onSubmitted }) {
  const defaultDistrict = ODISHA_LOCATIONS[user?.district] ? user.district : 'Bhubaneswar';
  const defaultWard = ODISHA_LOCATIONS[defaultDistrict].wards[0];

  const [sourceLanguage, setSourceLanguage] = useState(user?.preferred_language || 'or');
  const [originalText, setOriginalText] = useState('');
  const [district, setDistrict] = useState(defaultDistrict);
  const [ward, setWard] = useState(defaultWard.name);
  const [landmark, setLandmark] = useState(defaultWard.landmark);
  const [coords, setCoords] = useState({ lat: defaultWard.lat, lng: defaultWard.lng });

  const [isRecording, setIsRecording] = useState(false);
  const [sttStatus, setSttStatus] = useState('');
  const recognitionRef = useRef(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [potentialDuplicates, setPotentialDuplicates] = useState([]);

  // Editable draft fields populated from AI
  const [subject, setSubject] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState('MEDIUM');
  const [departmentCode, setDepartmentCode] = useState('WATER_SUPPLY');
  const [submissionMode, setSubmissionMode] = useState('MOCK_AUTHORIZED');
  const [officialPortalName, setOfficialPortalName] = useState('Jana Sunani (Odisha)');
  const [officialReferenceId, setOfficialReferenceId] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdRecord, setCreatedRecord] = useState(null);

  const wardsForDistrict = useMemo(
    () => ODISHA_LOCATIONS[district]?.wards || [],
    [district]
  );

  function handleDistrictChange(newDistrict) {
    setDistrict(newDistrict);
    const firstWard = ODISHA_LOCATIONS[newDistrict]?.wards?.[0];
    if (firstWard) {
      setWard(firstWard.name);
      setLandmark(firstWard.landmark);
      setCoords({ lat: firstWard.lat, lng: firstWard.lng });
    }
  }

  function handleWardChange(newWardName) {
    setWard(newWardName);
    const matched = wardsForDistrict.find((w) => w.name === newWardName);
    if (matched) {
      setLandmark(matched.landmark);
      setCoords({ lat: matched.lat, lng: matched.lng });
    }
  }

  function toggleVoiceRecording() {
    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSttStatus(
        'Browser Web Speech API unavailable in this browser. Use "Load Voice Sample" or type directly.'
      );
      return;
    }

    const langObj = LANGUAGES.find((l) => l.code === sourceLanguage);
    const recognition = new SpeechRecognition();
    recognition.lang = langObj?.bcp47 || 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
      setIsRecording(true);
      setSttStatus(`Listening (${langObj?.label || sourceLanguage})... Speak your grievance clearly.`);
    };

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(' ');
      setOriginalText(transcript);
    };

    recognition.onerror = (event) => {
      setIsRecording(false);
      setSttStatus(`Voice capture stopped (${event.error}). You can edit text or use Voice Sample.`);
    };

    recognition.onend = () => {
      setIsRecording(false);
      setSttStatus('Voice transcript captured. Review text or click Analyze.');
    };

    recognitionRef.current = recognition;
    recognition.start();
  }

  async function handleVoiceSample() {
    setError('');
    try {
      const res = await api.transcribe({ language: sourceLanguage, useSample: true });
      setOriginalText(res.transcript);
      setSttStatus(res.note);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAnalyze(e) {
    e.preventDefault();
    setError('');
    setCreatedRecord(null);
    if (!originalText.trim()) {
      setError('Please enter or record a grievance statement first.');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api.analyzeGrievance({
        originalText: originalText.trim(),
        sourceLanguage,
        district,
        ward,
        landmark,
        latitude: coords.lat,
        longitude: coords.lng
      });
      setAnalysis(res);
      setPotentialDuplicates(res.potentialDuplicates || []);
      setSubject(res.subject);
      setTranslatedText(res.translatedText);
      setCategory(res.category);
      setSeverity(res.severity);
      setDepartmentCode(res.recommendedDepartmentCode);
      setOfficialPortalName(res.recommendedPortal || 'Jana Sunani (Odisha)');
      setConsentGiven(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleCopyBrief() {
    if (!analysis?.officialBrief) return;
    const updatedBrief = [
      `GRIEVANCE BRIEF FOR ${officialPortalName.toUpperCase()}`,
      `--------------------------------------------------`,
      `Subject       : ${subject}`,
      `Department    : ${departments.find((d) => d.code === departmentCode)?.name || departmentCode}`,
      `Category      : ${category}`,
      `Urgency       : ${severity}`,
      `Location      : ${[landmark, ward, district].filter(Boolean).join(', ')}`,
      `Coordinates   : ${coords.lat}, ${coords.lng}`,
      `Source Lang   : ${sourceLanguage}`,
      ``,
      `Structured English Description:`,
      translatedText,
      ``,
      `Preserved Citizen Statement (${sourceLanguage}):`,
      originalText
    ].join('\n');

    await navigator.clipboard.writeText(updatedBrief);
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 2000);
  }

  async function handleSubmitGrievance(e) {
    e.preventDefault();
    setError('');
    if (!consentGiven) {
      setError('Please check the explicit consent confirmation before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createGrievance({
        originalText: originalText.trim(),
        translatedText: translatedText.trim(),
        aiSummary: analysis?.aiSummary || subject,
        subject: subject.trim(),
        description: translatedText.trim(),
        category,
        severity,
        sourceLanguage,
        departmentCode,
        recommendedDepartmentCode: analysis?.recommendedDepartmentCode || departmentCode,
        submissionMode,
        officialPortalName,
        officialReferenceId:
          submissionMode === 'ASSISTED_HANDOFF' && officialReferenceId.trim()
            ? officialReferenceId.trim()
            : null,
        district,
        ward,
        landmark,
        latitude: coords.lat,
        longitude: coords.lng,
        consentGiven: true
      });
      setCreatedRecord(res.grievance);
      if (onSubmitted) onSubmitted(res.grievance);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="px-4 py-2.5 text-xs bg-red-50 border border-red-200 text-red-800 rounded">
          {error}
        </div>
      )}

      {createdRecord && (
        <div className="bg-emerald-50 border border-emerald-200 rounded p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
              <FileCheck2 className="w-4 h-4" />
              Grievance Recorded: <span className="font-mono">{createdRecord.grievance_code}</span>
            </div>
            <p className="text-xs text-emerald-800">
              Mode:{' '}
              {createdRecord.submission_mode === 'MOCK_AUTHORIZED'
                ? `Mock Authorized Bridge (${createdRecord.official_portal_name} Ref: ${createdRecord.official_reference_id})`
                : `Assisted Portal Hand-off (${createdRecord.official_portal_name}${
                    createdRecord.official_reference_id
                      ? ` · Linked Ref: ${createdRecord.official_reference_id}`
                      : ' · Reference ID can be linked anytime in Tracking'
                  })`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSubmitted && onSubmitted(createdRecord, { openDetail: true })}
            className="px-3 py-1.5 text-xs font-medium bg-emerald-800 hover:bg-emerald-900 text-white rounded"
          >
            Open Tracking & Timeline
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Pane: Multilingual Voice/Text Input & Location */}
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-6 bg-white border border-slate-200 rounded p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                1. Citizen Statement (Voice or Text)
              </h2>
              <p className="text-xs text-slate-500">
                Describe the civic issue in any supported Indian language.
              </p>
            </div>
            <select
              value={sourceLanguage}
              onChange={(e) => setSourceLanguage(e.target.value)}
              className="text-xs border border-slate-300 bg-white rounded px-2.5 py-1.5 text-slate-800 font-medium focus:outline-none focus:border-blue-600"
              aria-label="Source language"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          {/* Voice Bar */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200 rounded p-2.5">
            <button
              type="button"
              onClick={toggleVoiceRecording}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors ${
                isRecording
                  ? 'bg-red-700 text-white border-red-800'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              {isRecording ? 'Stop Recording' : 'Record Voice (Web Speech)'}
            </button>
            <button
              type="button"
              onClick={handleVoiceSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Load Regional Voice Sample
            </button>
            {sttStatus && <span className="text-[11px] text-slate-600 w-full mt-1">{sttStatus}</span>}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Original Statement (Preserved Verbatim)
            </label>
            <textarea
              rows={4}
              value={originalText}
              onChange={(e) => setOriginalText(e.target.value)}
              placeholder="Type or record your grievance here (e.g., Odia, Hindi, English)..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">District</label>
              <select
                value={district}
                onChange={(e) => handleDistrictChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-blue-600"
              >
                {Object.keys(ODISHA_LOCATIONS).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Ward / Zone</label>
              <select
                value={ward}
                onChange={(e) => handleWardChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-blue-600"
              >
                {wardsForDistrict.map((w) => (
                  <option key={w.name} value={w.name}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Landmark / Street Reference
            </label>
            <input
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Nearest market, bus stand, or street lane"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-blue-600"
            />
          </div>

          <CivicMap
            mode="picker"
            selectedLocation={{ district, ward, lat: coords.lat, lng: coords.lng }}
            onSelectCoordinates={(nextCoords) => setCoords(nextCoords)}
          />

          <button
            type="submit"
            disabled={analyzing}
            className="w-full bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white text-sm font-medium py-2.5 px-4 rounded flex items-center justify-center gap-2"
          >
            <span>
              {analyzing
                ? 'Translating & Classifying Grievance...'
                : 'Analyze, Translate & Draft Grievance'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Right Pane: AI Structured Review, Official Portal Handoff & Consent */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded p-5">
          <div className="border-b border-slate-200 pb-3 mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                2. AI Draft Review & Official Portal Submission
              </h2>
              <p className="text-xs text-slate-500">
                Verify translated text, recommended department, and submission channel.
              </p>
            </div>
            {analysis && (
              <span className="text-[11px] font-mono text-slate-500 border border-slate-200 bg-slate-50 px-2 py-0.5 rounded">
                {analysis.provider}
              </span>
            )}
          </div>

          {!analysis ? (
            <div className="py-12 px-4 text-center border border-dashed border-slate-300 rounded bg-slate-50">
              <p className="text-sm font-medium text-slate-700">
                No structured draft generated yet
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Enter or record a complaint on the left, then click &ldquo;Analyze, Translate &amp;
                Draft Grievance&rdquo; to preview the official English translation, severity, and
                recommended department.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmitGrievance} className="space-y-4">
              {potentialDuplicates.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded p-3 text-xs text-amber-900">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                    Similar Open Grievance(s) Detected Nearby
                  </div>
                  <ul className="mt-1.5 space-y-1">
                    {potentialDuplicates.map((d) => (
                      <li key={d.grievance_code} className="flex items-center justify-between gap-2">
                        <span>
                          <span className="font-mono font-medium">{d.grievance_code}</span> —{' '}
                          {d.subject}
                        </span>
                        <span className="text-[11px] text-amber-800 shrink-0">
                          {Math.round(d.similarity_score * 100)}% match
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="bg-slate-50 border border-slate-200 rounded p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Preserved Original Statement ({sourceLanguage})
                </div>
                <p className="text-xs text-slate-700 whitespace-pre-wrap">{originalText}</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Official Grievance Subject (Editable)
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Translated &amp; Structured English Description (Editable)
                </label>
                <textarea
                  rows={3}
                  required
                  value={translatedText}
                  onChange={(e) => setTranslatedText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Recommended Department
                  </label>
                  <select
                    value={departmentCode}
                    onChange={(e) => setDepartmentCode(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-blue-600"
                  >
                    {departments.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Urgency / Severity
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value)}
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-blue-600"
                    >
                      <option value="CRITICAL">CRITICAL (24h SLA)</option>
                      <option value="HIGH">HIGH (48h SLA)</option>
                      <option value="MEDIUM">MEDIUM (72h SLA)</option>
                      <option value="LOW">LOW (120h SLA)</option>
                    </select>
                    <SeverityBadge severity={severity} />
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                <span className="font-semibold text-slate-700">Routing Rationale:</span>{' '}
                {analysis.routingRationale}
              </div>

              {/* Submission Mode Toggle */}
              <div className="border border-slate-200 rounded p-3.5 space-y-3">
                <div className="text-xs font-semibold text-slate-800">
                  Official Government Portal Integration Mode
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSubmissionMode('MOCK_AUTHORIZED')}
                    className={`text-left p-2.5 rounded border text-xs transition-colors ${
                      submissionMode === 'MOCK_AUTHORIZED'
                        ? 'border-blue-700 bg-blue-50 text-blue-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-semibold">Mock Authorized Submission</div>
                    <div className="text-[11px] opacity-80 mt-0.5">
                      Direct simulated bridge; generates GrievanceFlow &amp; Official Portal Ref ID.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmissionMode('ASSISTED_HANDOFF')}
                    className={`text-left p-2.5 rounded border text-xs transition-colors ${
                      submissionMode === 'ASSISTED_HANDOFF'
                        ? 'border-blue-700 bg-blue-50 text-blue-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-semibold">Assisted Portal Hand-off</div>
                    <div className="text-[11px] opacity-80 mt-0.5">
                      Copy-ready brief for CPGRAMS / Jana Sunani; link official ID after filing.
                    </div>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Target Official Portal
                    </label>
                    <select
                      value={officialPortalName}
                      onChange={(e) => setOfficialPortalName(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    >
                      <option value="Jana Sunani (Odisha)">Jana Sunani (Odisha)</option>
                      <option value="CPGRAMS (Central)">CPGRAMS (Central)</option>
                    </select>
                  </div>
                  {submissionMode === 'ASSISTED_HANDOFF' && (
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        Official Reference ID (Optional now)
                      </label>
                      <input
                        type="text"
                        value={officialReferenceId}
                        onChange={(e) => setOfficialReferenceId(e.target.value)}
                        placeholder="e.g. JSN-OD-2026-99102"
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                      />
                    </div>
                  )}
                </div>

                {submissionMode === 'ASSISTED_HANDOFF' && (
                  <div className="bg-slate-50 border border-slate-200 rounded p-2.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-700">
                        Copy-Ready Official Portal Brief
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCopyBrief}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white border border-slate-300 rounded hover:bg-slate-100"
                        >
                          {copiedBrief ? (
                            <Check className="w-3 h-3 text-emerald-700" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          {copiedBrief ? 'Copied' : 'Copy Brief'}
                        </button>
                        <a
                          href={
                            officialPortalName.includes('CPGRAMS')
                              ? 'https://pgportal.gov.in/'
                              : 'https://janasunani.odisha.gov.in/'
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-800 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                        >
                          Open Portal <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                    <pre className="text-[11px] font-mono text-slate-700 whitespace-pre-wrap max-h-28 overflow-y-auto bg-white border border-slate-200 p-2 rounded">
                      {analysis.officialBrief}
                    </pre>
                  </div>
                )}
              </div>

              {/* Explicit Consent */}
              <label className="flex items-start gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-800"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  <strong>Explicit Citizen Consent:</strong> I verify that the translated summary
                  accurately represents my grievance and consent to GrievanceFlow storing my
                  original statement, routing metadata, and submitting/tracking this record.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting || !consentGiven}
                className="w-full bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-medium py-2.5 px-4 rounded transition-colors"
              >
                {submitting
                  ? 'Saving Grievance Record...'
                  : submissionMode === 'MOCK_AUTHORIZED'
                    ? 'Confirm Consent & Submit via Mock Authorized Bridge'
                    : 'Confirm Consent & Save Assisted Hand-off Record'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
