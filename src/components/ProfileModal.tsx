import React, { useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import {
  MAHARASHTRA_CROPS,
  MAHARASHTRA_DISTRICTS,
  SOIL_TYPES,
} from '../lib/districts.ts';
import { translations } from '../i18n/translations.ts';
import { AppLanguage, UserProfile } from '../types/agriculture.ts';

interface ProfileModalProps {
  profile: UserProfile;
  language: AppLanguage;
  onClose: () => void;
  onUpdated: (updated: UserProfile) => void;
}

export function ProfileModal({
  profile,
  language,
  onClose,
  onUpdated,
}: ProfileModalProps) {
  const t = translations[language];
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [district, setDistrict] = useState(profile.district);
  const [taluka, setTaluka] = useState(profile.taluka || '');
  const [farmAreaAcres, setFarmAreaAcres] = useState(String(profile.farmAreaAcres));
  const [primaryCrop, setPrimaryCrop] = useState(profile.primaryCrop);
  const [soilType, setSoilType] = useState(profile.soilType);
  const [preferredLanguage, setPreferredLanguage] = useState<AppLanguage>(
    profile.preferredLanguage
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const areaNum = Number(farmAreaAcres);
    if (!displayName.trim() || !Number.isFinite(areaNum) || areaNum < 0.1) return;

    setSaving(true);
    const updates: Record<string, unknown> = {
      displayName: displayName.trim().slice(0, 120),
      district: district.slice(0, 80),
      taluka: taluka.trim().slice(0, 80),
      farmAreaAcres: Number(areaNum.toFixed(2)),
      primaryCrop: primaryCrop.slice(0, 60),
      soilType: soilType.slice(0, 60),
      preferredLanguage,
      updatedAt: serverTimestamp(),
    };

    const path = `users/${profile.uid}`;
    try {
      await updateDoc(doc(db, 'users', profile.uid), updates);
      onUpdated({
        ...profile,
        displayName: displayName.trim().slice(0, 120),
        district,
        taluka: taluka.trim() || undefined,
        farmAreaAcres: Number(areaNum.toFixed(2)),
        primaryCrop,
        soilType,
        preferredLanguage,
      });
      onClose();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-display text-lg font-semibold text-slate-900">
            {t.actions.editProfile}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t.auth.fullName}
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.auth.district}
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
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.auth.taluka}
              </label>
              <input
                type="text"
                maxLength={80}
                value={taluka}
                onChange={(e) => setTaluka(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.auth.farmArea}
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="10000"
                required
                value={farmAreaAcres}
                onChange={(e) => setFarmAreaAcres(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.auth.primaryCrop}
              </label>
              <select
                value={primaryCrop}
                onChange={(e) => setPrimaryCrop(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {MAHARASHTRA_CROPS.map((c) => (
                  <option key={c.id} value={c.nameEn}>
                    {language === 'mr' ? c.nameMr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.auth.soilType}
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
                {t.auth.preferredLang}
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) =>
                  setPreferredLanguage(e.target.value as AppLanguage)
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="mr">मराठी (Marathi)</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg"
            >
              {t.actions.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg whitespace-nowrap"
            >
              {t.actions.saveProfile}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
