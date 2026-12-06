import {
  LayoutDashboard,
  Sprout,
  Microscope,
  CloudSun,
  History,
  Shield,
  LogOut,
} from 'lucide-react';
import { translations } from '../i18n/translations.ts';
import { AppLanguage, NavSection, UserProfile } from '../types/agriculture.ts';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  language: AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
  profile: UserProfile;
  isAdmin: boolean;
  onSignOut: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  language,
  onLanguageChange,
  profile,
  isAdmin,
  onSignOut,
}: SidebarProps) {
  const t = translations[language];

  const navItems: {
    id: NavSection;
    label: string;
    icon: typeof LayoutDashboard;
    adminOnly?: boolean;
  }[] = [
    { id: 'overview', label: t.nav.overview, icon: LayoutDashboard },
    { id: 'fertilizer', label: t.nav.fertilizer, icon: Sprout },
    { id: 'disease', label: t.nav.disease, icon: Microscope },
    { id: 'weather', label: t.nav.weather, icon: CloudSun },
    { id: 'history', label: t.nav.history, icon: History },
    { id: 'admin', label: t.nav.admin, icon: Shield, adminOnly: true },
  ];

  const visibleItems = navItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside className="w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col justify-between min-h-screen">
      <div className="p-5 space-y-6">
        {/* Brand Mark */}
        <div className="flex items-center gap-2.5 px-1">
          <div className="w-8 h-8 rounded-lg bg-emerald-700 flex items-center justify-center shrink-0">
            <Sprout className="w-4 h-4 text-white" />
          </div>
          <span className="font-display text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap">
            {t.brandName}
          </span>
        </div>

        {/* Workspace Language Switcher */}
        <div className="p-1 bg-slate-100 rounded-lg flex items-center gap-1">
          <button
            type="button"
            onClick={() => onLanguageChange('mr')}
            className={`flex-1 py-1.5 px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              language === 'mr'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            मराठी
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            className={`flex-1 py-1.5 px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              language === 'en'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            English
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1" aria-label="Primary Workspace Navigation">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Farmer Account Footer */}
      <div className="p-4 border-t border-slate-200 space-y-3">
        <div className="px-1 space-y-0.5">
          <p className="text-sm font-medium text-slate-900 truncate">
            {profile.displayName}
          </p>
          <p className="text-xs text-slate-500 truncate">
            {profile.district} · {profile.farmAreaAcres} ac
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>{t.actions.signOut}</span>
        </button>
      </div>
    </aside>
  );
}
