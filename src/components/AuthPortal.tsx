import React, { useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Sprout, ShieldCheck, CloudSun, Microscope, ArrowRight } from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleAuthProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase.ts';
import {
  MAHARASHTRA_CROPS,
  MAHARASHTRA_DISTRICTS,
  SOIL_TYPES,
} from '../lib/districts.ts';
import { translations } from '../i18n/translations.ts';
import { AppLanguage, UserProfile } from '../types/agriculture.ts';

interface AuthPortalProps {
  firebaseUser: User | null;
  needsProfileSetup: boolean;
  language: AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
  onProfileCreated: (profile: UserProfile) => void;
}

export function AuthPortal({
  firebaseUser,
  needsProfileSetup,
  language,
  onLanguageChange,
  onProfileCreated,
}: AuthPortalProps) {
  const t = translations[language];
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Registration form fields
  const [displayName, setDisplayName] = useState(
    firebaseUser?.displayName || ''
  );
  const [district, setDistrict] = useState('Pune');
  const [taluka, setTaluka] = useState('');
  const [farmAreaAcres, setFarmAreaAcres] = useState('4.5');
  const [primaryCrop, setPrimaryCrop] = useState('Soybean');
  const [soilType, setSoilType] = useState('Black Cotton Soil (Regur)');
  const [preferredLanguage, setPreferredLanguage] = useState<AppLanguage>(language);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      if (result.user.displayName && !displayName) {
        setDisplayName(result.user.displayName);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;

    const cleanName = displayName.trim();
    const areaNum = Number(farmAreaAcres);

    if (!cleanName) {
      setErrorMsg(
        language === 'mr' ? 'कृपया पूर्ण नाव भरा.' : 'Please enter your full name.'
      );
      return;
    }
    if (!Number.isFinite(areaNum) || areaNum < 0.1 || areaNum > 10000) {
      setErrorMsg(
        language === 'mr'
          ? 'कृपया ०.१ ते १०,००० एकर दरम्यान वैध क्षेत्रफळ भरा.'
          : 'Please enter a valid farm area between 0.1 and 10,000 acres.'
      );
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    const assignedRole =
      firebaseUser.email?.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'farmer';

    const profilePayload: Record<string, unknown> = {
      uid: firebaseUser.uid,
      email: firebaseUser.email ?? '',
      displayName: cleanName.slice(0, 120),
      district: district.slice(0, 80),
      farmAreaAcres: Number(areaNum.toFixed(2)),
      primaryCrop: primaryCrop.slice(0, 60),
      soilType: soilType.slice(0, 60),
      preferredLanguage,
      role: assignedRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (taluka.trim()) {
      profilePayload.taluka = taluka.trim().slice(0, 80);
    }

    const userPath = `users/${firebaseUser.uid}`;
    try {
      await setDoc(doc(db, 'users', firebaseUser.uid), profilePayload);
      onLanguageChange(preferredLanguage);
      onProfileCreated({
        uid: firebaseUser.uid,
        email: firebaseUser.email ?? '',
        displayName: cleanName.slice(0, 120),
        district,
        taluka: taluka.trim() || undefined,
        farmAreaAcres: Number(areaNum.toFixed(2)),
        primaryCrop,
        soilType,
        preferredLanguage,
        role: assignedRole,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, userPath);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9F7] flex flex-col">
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-screen">
        {/* Left Editorial Hero Column */}
        <div className="lg:col-span-7 relative bg-emerald-950 text-white overflow-hidden flex flex-col justify-between p-8 lg:p-14">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_precision_farm_1796580363440.jpg"
              alt="Maharashtra terraced precision farmland"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/30" />

          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center">
                <Sprout className="w-5 h-5 text-white" />
              </div>
              <span className="font-display text-xl font-semibold tracking-tight text-white">
                {t.brandName}
              </span>
            </div>
            <span className="text-xs text-emerald-100/90 font-medium">
              {t.brandTagline}
            </span>
          </div>

          <div className="relative z-10 max-w-2xl space-y-6 my-12">
            <h1 className="font-display text-4xl xl:text-5xl font-semibold leading-tight text-white">
              {t.auth.heroTitle}
            </h1>
            <p className="text-base xl:text-lg text-slate-200 leading-relaxed max-w-xl">
              {t.auth.heroSubtitle}
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-white/20">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-300 text-sm font-medium">
                <Sprout className="w-4 h-4 shrink-0" />
                <span>{t.nav.fertilizer}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {language === 'mr'
                  ? 'N-P-K आणि सामू तपासणीनुसार अचूक खत प्रमाण.'
                  : 'NPK & soil pH balanced dosage per acre.'}
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-300 text-sm font-medium">
                <Microscope className="w-4 h-4 shrink-0" />
                <span>{t.nav.disease}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {language === 'mr'
                  ? 'पानाच्या फोटोवरून रोग ओळख आणि फवारणी उपाय.'
                  : 'Leaf photo pathology & spray dosage.'}
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-300 text-sm font-medium">
                <CloudSun className="w-4 h-4 shrink-0" />
                <span>{t.nav.weather}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {language === 'mr'
                  ? '७ दिवसांचा पाऊस, आर्द्रता आणि फवारणी सल्ला.'
                  : '7-day rainfall, ET₀ & spray suitability.'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Auth & Registration Workspace */}
        <div className="lg:col-span-5 bg-white flex flex-col justify-between p-8 lg:p-12 border-l border-slate-200">
          <div className="flex items-center justify-end">
            <div
              role="group"
              aria-label="Language selection"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                onClick={() => {
                  onLanguageChange('mr');
                  setPreferredLanguage('mr');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  language === 'mr'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => {
                  onLanguageChange('en');
                  setPreferredLanguage('en');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  language === 'en'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="max-w-md w-full mx-auto my-8 space-y-6">
            {!needsProfileSetup ? (
              <>
                <div className="inline-flex w-full p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setAuthTab('login')}
                    className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                      authTab === 'login'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.auth.loginTab}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab('register')}
                    className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                      authTab === 'register'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.auth.registerTab}
                  </button>
                </div>

                <div className="space-y-2">
                  <h2 className="font-display text-2xl font-semibold text-slate-900">
                    {authTab === 'login'
                      ? t.auth.loginHeading
                      : t.auth.registerHeading}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {authTab === 'login'
                      ? t.auth.loginDesc
                      : t.auth.registerDesc}
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="w-full flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {loading
                      ? t.auth.signingIn
                      : authTab === 'login'
                      ? t.actions.signInGoogle
                      : t.actions.registerFarmer}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
                  <p>
                    {language === 'mr'
                      ? 'प्रत्येक शेतकऱ्याचा डेटा सुरक्षितपणे त्यांच्या खात्याशी जोडलेला असतो.'
                      : 'Verified Google authentication keeps each farmer’s field history private and synced across devices.'}
                  </p>
                </div>
              </>
            ) : (
              <form onSubmit={handleCompleteRegistration} className="space-y-4">
                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl font-semibold text-slate-900">
                    {t.auth.setupHeading}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {t.auth.setupDesc}
                  </p>
                  <p className="text-xs text-slate-500 font-mono-tabular">
                    {firebaseUser?.email}
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                    {errorMsg}
                  </div>
                )}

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
                          {language === 'mr' ? `${d.nameMr} (${d.nameEn})` : d.nameEn}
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

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {t.actions.completeRegistration}
                  </button>
                  <button
                    type="button"
                    onClick={() => signOut(auth)}
                    className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg whitespace-nowrap"
                  >
                    {t.actions.backToLogin}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>{t.brandName}</span>
            <span>Maharashtra Precision Agronomy</span>
          </div>
        </div>
      </div>
    </div>
  );
}
