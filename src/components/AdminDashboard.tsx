import { useEffect, useState } from 'react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { Loader2, ShieldAlert } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { translations } from '../i18n/translations.ts';
import { AppLanguage, PredictionRecord, UserProfile } from '../types/agriculture.ts';

interface AdminDashboardProps {
  language: AppLanguage;
  isAdmin: boolean;
}

export function AdminDashboard({ language, isAdmin }: AdminDashboardProps) {
  const t = translations[language];
  const [loading, setLoading] = useState(true);
  const [farmers, setFarmers] = useState<UserProfile[]>([]);
  const [allPredictions, setAllPredictions] = useState<PredictionRecord[]>([]);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadAdminData() {
      setLoading(true);
      try {
        const usersSnap = await getDocs(query(collection(db, 'users'), limit(50)));
        const predsSnap = await getDocs(
          query(
            collection(db, 'predictions'),
            orderBy('createdAt', 'desc'),
            limit(50)
          )
        );
        if (!cancelled) {
          setFarmers(
            usersSnap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id }))
          );
          setAllPredictions(
            predsSnap.docs.map((d) => ({
              ...(d.data() as Omit<PredictionRecord, 'id'>),
              id: d.id,
            }))
          );
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'users|predictions');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadAdminData();
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
        <ShieldAlert className="w-7 h-7 text-red-700 mx-auto" />
        <p className="text-sm font-medium text-slate-700">{t.admin.accessDenied}</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
        <Loader2 className="w-6 h-6 text-emerald-700 animate-spin mx-auto" />
        <p className="text-sm text-slate-600">Loading platform analytics...</p>
      </div>
    );
  }

  const totalAcres = farmers.reduce(
    (sum, f) => sum + (Number(f.farmAreaAcres) || 0),
    0
  );
  const highAlerts = allPredictions.filter(
    (p) => p.severityOrStatus === 'High' || p.severityOrStatus === 'Critical'
  ).length;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          {t.admin.heading}
        </h2>
        <p className="text-sm text-slate-600">{t.admin.subheading}</p>
      </div>

      {/* Admin KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            {t.admin.totalFarmers}
          </p>
          <p className="font-mono-tabular text-3xl font-semibold text-slate-900">
            {farmers.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            {t.admin.totalAcres}
          </p>
          <p className="font-mono-tabular text-3xl font-semibold text-emerald-700">
            {totalAcres.toFixed(1)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            {t.admin.totalScans}
          </p>
          <p className="font-mono-tabular text-3xl font-semibold text-slate-900">
            {allPredictions.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            {t.admin.highAlerts}
          </p>
          <p className="font-mono-tabular text-3xl font-semibold text-red-700">
            {highAlerts}
          </p>
        </div>
      </div>

      {/* Farmers Directory */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-base font-semibold text-slate-900">
            {t.admin.farmersTable}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-6">{t.admin.colName}</th>
                <th className="py-2.5 px-4">{t.admin.colDistrict}</th>
                <th className="py-2.5 px-4">{t.admin.colCrop}</th>
                <th className="py-2.5 px-4 text-right">{t.admin.colAcres}</th>
                <th className="py-2.5 px-6 text-right">{t.admin.colRole}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {farmers.map((f) => (
                <tr key={f.uid} className="hover:bg-slate-50">
                  <td className="py-3 px-6">
                    <div className="font-medium text-slate-900">{f.displayName}</div>
                    <div className="text-xs text-slate-500">{f.email}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                    {f.district}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                    {f.primaryCrop}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-900">
                    {f.farmAreaAcres}
                  </td>
                  <td className="py-3 px-6 text-right text-xs font-medium text-slate-700">
                    {f.role}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Platform-Wide Predictions Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-base font-semibold text-slate-900">
            {t.admin.recentPredictions}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-6">{t.admin.colName}</th>
                <th className="py-2.5 px-4">{t.history.colType}</th>
                <th className="py-2.5 px-4">{t.history.colCrop}</th>
                <th className="py-2.5 px-4">{t.history.colTitle}</th>
                <th className="py-2.5 px-6 text-right">{t.history.colStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {allPredictions.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="py-3 px-6 text-xs text-slate-700 whitespace-nowrap">
                    {p.farmerName} · {p.district}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                    {p.type}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-900 whitespace-nowrap">
                    {p.crop}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700 max-w-sm truncate">
                    {p.title}
                  </td>
                  <td className="py-3 px-6 text-right text-xs font-medium text-slate-700 whitespace-nowrap">
                    {p.severityOrStatus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
