import React, { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { CheckCircle2, Loader2, Sprout } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import {
  GROWTH_STAGES,
  MAHARASHTRA_CROPS,
  MAHARASHTRA_DISTRICTS,
  SOIL_TYPES,
} from '../lib/districts.ts';
import { translations } from '../i18n/translations.ts';
import {
  AppLanguage,
  FertilizerRecommendationResponse,
  UserProfile,
} from '../types/agriculture.ts';

interface FertilizerModuleProps {
  language: AppLanguage;
  profile: UserProfile;
}

export function FertilizerModule({ language, profile }: FertilizerModuleProps) {
  const t = translations[language];

  const [crop, setCrop] = useState(profile.primaryCrop || 'Soybean');
  const [district, setDistrict] = useState(profile.district || 'Pune');
  const [soilType, setSoilType] = useState(
    profile.soilType || 'Black Cotton Soil (Regur)'
  );
  const [growthStage, setGrowthStage] = useState('Sowing / Basal Stage');
  const [nitrogen, setNitrogen] = useState('140');
  const [phosphorus, setPhosphorus] = useState('22');
  const [potassium, setPotassium] = useState('185');
  const [soilPh, setSoilPh] = useState('7.4');
  const [moisture, setMoisture] = useState('42');
  const [areaAcres, setAreaAcres] = useState(String(profile.farmAreaAcres || 4));

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);
  const [result, setResult] = useState<FertilizerRecommendationResponse | null>(null);

  const loadSampleData = () => {
    setCrop('Cotton');
    setDistrict('Jalgaon');
    setSoilType('Black Cotton Soil (Regur)');
    setGrowthStage('Vegetative Growth');
    setNitrogen('110');
    setPhosphorus('16');
    setPotassium('210');
    setSoilPh('7.8');
    setMoisture('38');
    setAreaAcres('5');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSavedFlag(false);
    setLoading(true);

    const nVal = Number(nitrogen);
    const pVal = Number(phosphorus);
    const kVal = Number(potassium);
    const phVal = Number(soilPh);
    const moistVal = Number(moisture);
    const areaVal = Number(areaAcres);

    try {
      const response = await fetch('/api/agriculture/fertilizer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop,
          district,
          soilType,
          growthStage,
          nitrogen: nVal,
          phosphorus: pVal,
          potassium: kVal,
          soilPh: phVal,
          moisture: moistVal,
          areaAcres: areaVal,
          language,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Fertilizer API request failed.');
      }

      const rec = data as FertilizerRecommendationResponse;
      setResult(rec);

      const dosageText = rec.commercialFertilizers
        .map((f) => `${f.name}: ${f.totalKgForFarm} kg (${f.timing})`)
        .join(' | ')
        .slice(0, 780);

      const cleanSteps = (rec.actionSteps || [])
        .slice(0, 6)
        .map((s) => String(s).slice(0, 280));

      try {
        await addDoc(collection(db, 'predictions'), {
          userId: profile.uid,
          farmerName: profile.displayName.slice(0, 120),
          district: district.slice(0, 80),
          type: 'fertilizer',
          crop: crop.slice(0, 80),
          language,
          title: rec.title.slice(0, 200),
          summary: rec.summary.slice(0, 1450),
          severityOrStatus: rec.nutrientBalanceStatus.slice(0, 60),
          nitrogen: nVal,
          phosphorus: pVal,
          potassium: kVal,
          soilPh: phVal,
          areaAcres: areaVal,
          dosageSummary: dosageText,
          organicAdvice: rec.organicAlternatives.slice(0, 780),
          actionSteps: cleanSteps,
          status: 'active',
          createdAt: serverTimestamp(),
        });
        setSavedFlag(true);
      } catch (fsErr) {
        handleFirestoreError(fsErr, OperationType.CREATE, 'predictions');
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to generate recommendation.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            {t.fertilizer.heading}
          </h2>
          <p className="text-sm text-slate-600">{t.fertilizer.subheading}</p>
        </div>
        <button
          type="button"
          onClick={loadSampleData}
          className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {t.actions.loadSampleSoil}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Soil Input Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.fertilizer.cropLabel}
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
                {t.fertilizer.districtLabel}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.fertilizer.soilLabel}
              </label>
              <select
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {SOIL_TYPES.map((s) => (
                  <option key={s.id} value={s.nameEn}>
                    {language === 'mr' ? s.nameMr : s.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.fertilizer.stageLabel}
              </label>
              <select
                value={growthStage}
                onChange={(e) => setGrowthStage(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {GROWTH_STAGES.map((g) => (
                  <option key={g.id} value={g.nameEn}>
                    {language === 'mr' ? g.nameMr : g.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.fertilizer.nitrogenLabel}
              </label>
              <input
                type="number"
                min="0"
                max="1000"
                step="1"
                required
                value={nitrogen}
                onChange={(e) => setNitrogen(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.fertilizer.phosphorusLabel}
              </label>
              <input
                type="number"
                min="0"
                max="1000"
                step="1"
                required
                value={phosphorus}
                onChange={(e) => setPhosphorus(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.fertilizer.potassiumLabel}
              </label>
              <input
                type="number"
                min="0"
                max="1000"
                step="1"
                required
                value={potassium}
                onChange={(e) => setPotassium(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.fertilizer.phLabel}
              </label>
              <input
                type="number"
                min="0"
                max="14"
                step="0.1"
                required
                value={soilPh}
                onChange={(e) => setSoilPh(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.fertilizer.moistureLabel}
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                required
                value={moisture}
                onChange={(e) => setMoisture(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.fertilizer.areaLabel}
              </label>
              <input
                type="number"
                min="0.1"
                max="10000"
                step="0.1"
                required
                value={areaAcres}
                onChange={(e) => setAreaAcres(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.fertilizer.generating}</span>
              </>
            ) : (
              <>
                <Sprout className="w-4 h-4" />
                <span>{t.actions.generatePlan}</span>
              </>
            )}
          </button>
        </form>

        {/* Right Result Viewport */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          {!result && !loading && (
            <div className="py-16 text-center max-w-md mx-auto space-y-2">
              <Sprout className="w-8 h-8 text-emerald-700 mx-auto" />
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {t.fertilizer.emptyTitle}
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                {t.fertilizer.emptyDesc}
              </p>
            </div>
          )}

          {loading && (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-7 h-7 text-emerald-700 animate-spin mx-auto" />
              <p className="text-sm text-slate-600">{t.fertilizer.generating}</p>
            </div>
          )}

          {result && !loading && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{crop}</span>
                    <span aria-hidden="true">·</span>
                    <span>{district}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-emerald-800">
                      {result.nutrientBalanceStatus}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-slate-900">
                    {result.title}
                  </h3>
                </div>
                {savedFlag && (
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.fertilizer.savedNotice}</span>
                  </div>
                )}
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {result.summary}
              </p>

              {/* Target NPK Strip */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">
                  {t.fertilizer.targetNpk}
                </p>
                <div className="grid grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <div>
                    <span className="text-xs text-slate-500 block">N</span>
                    <span className="font-mono-tabular text-xl font-semibold text-slate-900">
                      {result.npkTargetKgPerHectare.nitrogen} kg/ha
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">P</span>
                    <span className="font-mono-tabular text-xl font-semibold text-slate-900">
                      {result.npkTargetKgPerHectare.phosphorus} kg/ha
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">K</span>
                    <span className="font-mono-tabular text-xl font-semibold text-slate-900">
                      {result.npkTargetKgPerHectare.potassium} kg/ha
                    </span>
                  </div>
                </div>
              </div>

              {/* Commercial Fertilizer Table */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-slate-900">
                  {t.fertilizer.scheduleTitle}
                </h4>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                        <th className="py-2.5 px-4">{t.fertilizer.colFertilizer}</th>
                        <th className="py-2.5 px-3 text-right">{t.fertilizer.colQuantity}</th>
                        <th className="py-2.5 px-4">{t.fertilizer.colTiming}</th>
                        <th className="py-2.5 px-4">{t.fertilizer.colNotes}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {result.commercialFertilizers.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {row.name}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-emerald-800 whitespace-nowrap">
                            {row.totalKgForFarm} kg
                          </td>
                          <td className="py-2.5 px-4 text-xs text-slate-700">
                            {row.timing}
                          </td>
                          <td className="py-2.5 px-4 text-xs text-slate-600">
                            {row.notes}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Advisory Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-slate-900">
                    {t.fertilizer.soilCorrection}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {result.soilCorrectionAdvice}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-slate-900">
                    {t.fertilizer.organicAlt}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {result.organicAlternatives}
                  </p>
                </div>
              </div>

              {result.micronutrients.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-slate-900">
                    {t.fertilizer.micronutrients}
                  </h4>
                  <p className="text-xs text-slate-600">
                    {result.micronutrients.join(' · ')}
                  </p>
                </div>
              )}

              {result.actionSteps.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-900">
                    {t.fertilizer.actionSteps}
                  </h4>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700 leading-relaxed">
                    {result.actionSteps.map((step, i) => (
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
