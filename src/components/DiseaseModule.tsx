import React, { useRef, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Microscope,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { MAHARASHTRA_CROPS, MAHARASHTRA_DISTRICTS } from '../lib/districts.ts';
import { translations } from '../i18n/translations.ts';
import {
  AppLanguage,
  DiseaseDetectionResponse,
  UserProfile,
} from '../types/agriculture.ts';

interface DiseaseModuleProps {
  language: AppLanguage;
  profile: UserProfile;
}

async function compressImageToBase64(
  file: File
): Promise<{ base64: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas initialization failed.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ base64, mimeType: 'image/jpeg', previewUrl: dataUrl });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function DiseaseModule({ language, profile }: DiseaseModuleProps) {
  const t = translations[language];
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [crop, setCrop] = useState(profile.primaryCrop || 'Soybean');
  const [district, setDistrict] = useState(profile.district || 'Pune');
  const [symptomsNotes, setSymptomsNotes] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);
  const [result, setResult] = useState<DiseaseDetectionResponse | null>(null);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setSavedFlag(false);

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a JPEG, PNG, or WebP image file.');
      return;
    }

    try {
      const compressed = await compressImageToBase64(file);
      setPreviewUrl(compressed.previewUrl);
      setImageBase64(compressed.base64);
      setMimeType(compressed.mimeType);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageBase64) {
      setErrorMsg(t.disease.emptyDesc);
      return;
    }

    setErrorMsg(null);
    setSavedFlag(false);
    setLoading(true);

    try {
      const response = await fetch('/api/agriculture/disease', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          crop,
          district,
          symptomsNotes,
          language,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Disease analysis failed.');
      }

      const diagnosis = data as DiseaseDetectionResponse;
      setResult(diagnosis);

      if (diagnosis.isPlantLeaf) {
        const cleanSteps = (diagnosis.preventiveSteps || [])
          .slice(0, 6)
          .map((s) => String(s).slice(0, 280));

        try {
          await addDoc(collection(db, 'predictions'), {
            userId: profile.uid,
            farmerName: profile.displayName.slice(0, 120),
            district: district.slice(0, 80),
            type: 'disease',
            crop: crop.slice(0, 80),
            language,
            title: diagnosis.diseaseName.slice(0, 200),
            summary: diagnosis.summary.slice(0, 1450),
            severityOrStatus: diagnosis.severity.slice(0, 60),
            dosageSummary: diagnosis.chemicalTreatment.slice(0, 780),
            organicAdvice: diagnosis.organicRemedy.slice(0, 780),
            actionSteps: cleanSteps,
            status: 'active',
            createdAt: serverTimestamp(),
          });
          setSavedFlag(true);
        } catch (fsErr) {
          handleFirestoreError(fsErr, OperationType.CREATE, 'predictions');
        }
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to analyze crop image.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getSeverityStyle = (severity: DiseaseDetectionResponse['severity']) => {
    switch (severity) {
      case 'Healthy':
        return 'text-emerald-800 bg-emerald-50 border-emerald-200';
      case 'Low':
        return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'Moderate':
        return 'text-amber-800 bg-amber-50 border-amber-200';
      case 'High':
      case 'Critical':
        return 'text-red-800 bg-red-50 border-red-200';
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          {t.disease.heading}
        </h2>
        <p className="text-sm text-slate-600">{t.disease.subheading}</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Upload & Input Form */}
        <form
          onSubmit={handleAnalyze}
          className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFileChange(e.dataTransfer.files[0]);
            }}
            className="border-2 border-dashed border-slate-300 hover:border-emerald-600 rounded-xl p-5 text-center cursor-pointer transition-colors bg-slate-50/50"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleFileChange(e.target.files?.[0])}
              className="hidden"
            />
            {previewUrl ? (
              <div className="space-y-3">
                <img
                  src={previewUrl}
                  alt="Uploaded leaf specimen"
                  className="w-full h-56 object-cover rounded-lg border border-slate-200"
                />
                <p className="text-xs text-emerald-700 font-medium">
                  {t.disease.uploadPrompt}
                </p>
              </div>
            ) : (
              <div className="py-10 space-y-2">
                <Upload className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-sm font-medium text-slate-700">
                  {t.disease.uploadPrompt}
                </p>
                <p className="text-xs text-slate-500">{t.disease.uploadHint}</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.disease.cropLabel}
              </label>
              <select
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {MAHARASHTRA_CROPS.map((c) => (
                  <option key={c.id} value={c.nameEn}>
                    {language === 'mr' ? c.nameMr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.disease.districtLabel}
              </label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {MAHARASHTRA_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.nameEn}>
                    {language === 'mr' ? d.nameMr : d.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t.disease.notesLabel}
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={symptomsNotes}
              onChange={(e) => setSymptomsNotes(e.target.value)}
              placeholder={t.disease.notesPlaceholder}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !imageBase64}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.disease.analyzing}</span>
              </>
            ) : (
              <>
                <Microscope className="w-4 h-4" />
                <span>{t.actions.analyzeLeaf}</span>
              </>
            )}
          </button>
        </form>

        {/* Right Pathology Report */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          {!result && !loading && (
            <div className="py-16 text-center max-w-md mx-auto space-y-2">
              <Microscope className="w-8 h-8 text-emerald-700 mx-auto" />
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {t.disease.emptyTitle}
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                {t.disease.emptyDesc}
              </p>
            </div>
          )}

          {loading && (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-7 h-7 text-emerald-700 animate-spin mx-auto" />
              <p className="text-sm text-slate-600">{t.disease.analyzing}</p>
            </div>
          )}

          {result && !loading && !result.isPlantLeaf && (
            <div className="p-5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-sm leading-relaxed">{t.disease.nonLeafWarning}</p>
            </div>
          )}

          {result && !loading && result.isPlantLeaf && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{crop}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.disease.causalAgent}: {result.causalAgent}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {t.disease.confidence}: {result.confidencePercent}%
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-slate-900">
                    {result.diseaseName}
                  </h3>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded-md ${getSeverityStyle(
                      result.severity
                    )}`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>{result.severity}</span>
                  </span>
                  {savedFlag && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t.disease.savedNotice}</span>
                    </span>
                  )}
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {result.summary}
              </p>

              {result.observedSymptoms.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-slate-900">
                    {t.disease.symptoms}
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-xs text-slate-700">
                    {result.observedSymptoms.map((sym, idx) => (
                      <li key={idx}>{sym}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-slate-100">
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-slate-900">
                    {t.disease.chemicalTreatment}
                  </h4>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {result.chemicalTreatment}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-slate-900">
                    {t.disease.organicRemedy}
                  </h4>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {result.organicRemedy}
                  </p>
                </div>
              </div>

              {result.preventiveSteps.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-900">
                    {t.disease.preventiveSteps}
                  </h4>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700 leading-relaxed">
                    {result.preventiveSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
