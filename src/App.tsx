import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AuthPortal } from './components/AuthPortal.tsx';
import { DiseaseModule } from './components/DiseaseModule.tsx';
import { FertilizerModule } from './components/FertilizerModule.tsx';
import { HistoryModule } from './components/HistoryModule.tsx';
import { OverviewPanel } from './components/OverviewPanel.tsx';
import { ProfileModal } from './components/ProfileModal.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { TopBar } from './components/TopBar.tsx';
import { WeatherModule } from './components/WeatherModule.tsx';
import { MAHARASHTRA_DISTRICTS } from './lib/districts.ts';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './lib/firebase.ts';
import {
  AppLanguage,
  NavSection,
  PredictionRecord,
  UserProfile,
  WeatherForecastData,
} from './types/agriculture.ts';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [language, setLanguage] = useState<AppLanguage>('mr');
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [showProfileModal, setShowProfileModal] = useState(false);

  const [predictions, setPredictions] = useState<PredictionRecord[]>([]);

  // Live weather state
  const [selectedDistrictId, setSelectedDistrictId] = useState('pune');
  const [weather, setWeather] = useState<WeatherForecastData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const loadWeather = useCallback(
    async (opts: { districtId?: string; query?: string }) => {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const url = new URL('/api/weather', window.location.origin);
        if (opts.query) {
          url.searchParams.set('q', opts.query);
        } else if (opts.districtId) {
          url.searchParams.set('district', opts.districtId);
        }
        const res = await fetch(url.toString());
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Weather fetch failed.');
        }
        setWeather(data as WeatherForecastData);
      } catch (err: unknown) {
        setWeatherError(
          err instanceof Error ? err.message : 'Unable to fetch weather.'
        );
      } finally {
        setWeatherLoading(false);
      }
    },
    []
  );

  // Firebase Auth Subscription
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setProfile(null);
      setPredictions([]);

      if (user) {
        setProfileLoading(true);
        const userPath = `users/${user.uid}`;
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          if (snap.exists()) {
            const loaded = snap.data() as UserProfile;
            setProfile(loaded);
            setLanguage(loaded.preferredLanguage || 'mr');
            const matchedDistrict = MAHARASHTRA_DISTRICTS.find(
              (d) =>
                d.nameEn.toLowerCase() === loaded.district.toLowerCase() ||
                d.id === loaded.district.toLowerCase()
            );
            const districtId = matchedDistrict?.id || 'pune';
            setSelectedDistrictId(districtId);
            void loadWeather({ districtId });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, userPath);
        } finally {
          setProfileLoading(false);
        }
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, [loadWeather]);

  // Scoped Firestore Predictions Subscription
  const uid = firebaseUser?.uid;
  const hasProfile = Boolean(profile);
  useEffect(() => {
    if (!authReady || !uid || !hasProfile) return;

    const pathForOnSnapshot = 'predictions';
    const q = query(
      collection(db, pathForOnSnapshot),
      where('userId', '==', uid),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: PredictionRecord[] = snapshot.docs
          .map((d) => ({
            ...(d.data() as Omit<PredictionRecord, 'id'>),
            id: d.id,
          }))
          .sort((a, b) => {
            const secA =
              a.createdAt && typeof a.createdAt === 'object' && 'seconds' in a.createdAt
                ? a.createdAt.seconds
                : 0;
            const secB =
              b.createdAt && typeof b.createdAt === 'object' && 'seconds' in b.createdAt
                ? b.createdAt.seconds
                : 0;
            return secB - secA;
          });
        setPredictions(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, pathForOnSnapshot);
      }
    );

    return unsubscribe;
  }, [authReady, uid, hasProfile]);

  const isAdmin = Boolean(
    profile?.role === 'admin' ||
      (firebaseUser?.email?.toLowerCase() === ADMIN_EMAIL &&
        firebaseUser?.emailVerified)
  );

  const handleDistrictChange = (districtId: string) => {
    setSelectedDistrictId(districtId);
    void loadWeather({ districtId });
  };

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-[#F7F9F7] flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-700" />
          <span>KrishiDrishti...</span>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !profile) {
    return (
      <AuthPortal
        firebaseUser={firebaseUser}
        needsProfileSetup={Boolean(firebaseUser && !profile)}
        language={language}
        onLanguageChange={setLanguage}
        onProfileCreated={(created) => {
          setProfile(created);
          const matched = MAHARASHTRA_DISTRICTS.find(
            (d) => d.nameEn.toLowerCase() === created.district.toLowerCase()
          );
          const districtId = matched?.id || 'pune';
          setSelectedDistrictId(districtId);
          void loadWeather({ districtId });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F9F7] flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        language={language}
        onLanguageChange={setLanguage}
        profile={profile}
        isAdmin={isAdmin}
        onSignOut={() => {
          void signOut(auth);
        }}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          language={language}
          profile={profile}
          onOpenProfileModal={() => setShowProfileModal(true)}
        />

        <main className="flex-1 p-8 max-w-[1440px] w-full mx-auto">
          {activeSection === 'overview' && (
            <OverviewPanel
              language={language}
              profile={profile}
              predictions={predictions}
              weather={weather}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'fertilizer' && (
            <FertilizerModule language={language} profile={profile} />
          )}

          {activeSection === 'disease' && (
            <DiseaseModule language={language} profile={profile} />
          )}

          {activeSection === 'weather' && (
            <WeatherModule
              language={language}
              weather={weather}
              loading={weatherLoading}
              errorMsg={weatherError}
              selectedDistrictId={selectedDistrictId}
              onSelectDistrict={handleDistrictChange}
              onSearchLocation={(q) => void loadWeather({ query: q })}
            />
          )}

          {activeSection === 'history' && (
            <HistoryModule language={language} predictions={predictions} />
          )}

          {activeSection === 'admin' && (
            <AdminDashboard language={language} isAdmin={isAdmin} />
          )}
        </main>
      </div>

      {showProfileModal && (
        <ProfileModal
          profile={profile}
          language={language}
          onClose={() => setShowProfileModal(false)}
          onUpdated={(updated) => {
            setProfile(updated);
            setLanguage(updated.preferredLanguage);
          }}
        />
      )}
    </div>
  );
}
