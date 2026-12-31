import { lazy, Suspense, useEffect, useState } from 'react';
import { Activity, Award, BookOpen, Monitor, Settings, Stethoscope, Volume2, VolumeX } from 'lucide-react';
import BackgroundDecor from './BackgroundDecor.jsx';
import WorkspaceTheme from './components/WorkspaceTheme.jsx';
import AcilPage from './features/acil/AcilPage.jsx';
import { DOSE_INFO as BASE_DOSE_INFO } from './DrugKnowledge.js';
import { EXTRA_DOSE_INFO } from './ExtraDrugs.js';
import { ANESTHESIA_DRUG_CABINET, DRUG_CATEGORY_COLORS } from './data/drugCabinet.js';
import { SIMULATED_DRUG_EFFECTS, DRUG_SCENARIO_MAP, categoryIcon } from './utils/acilHelpers.js';
import './PracticeHub.css';

const IdameSimulation = lazy(() => import('./IdameWorkflow.jsx'));
const RealisticPage = lazy(() => import('./modes/realistic/RealisticPage.jsx'));
const ProfileTab = lazy(() => import('./ProfileTab.jsx'));
const DrugGuide = lazy(() => import('./DrugGuide.jsx'));
const SettingsTab = lazy(() => import('./SettingsTab.jsx'));

const DOSE_INFO = { ...BASE_DOSE_INFO, ...EXTRA_DOSE_INFO };

const TABS = [
  { id: 'simulator', label: 'Acil Simülasyon', icon: Stethoscope, activeClass: 'bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 shadow-lg shadow-emerald-500/25' },
  { id: 'idame', label: 'İdame Simülasyonu', icon: Activity, activeClass: 'bg-gradient-to-r from-emerald-200 to-teal-200 text-slate-950 shadow-lg shadow-emerald-500/25' },
  { id: 'realistic', label: 'Gerçekçi Mod', icon: Monitor, activeClass: 'bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950 shadow-lg shadow-cyan-500/25' },
  { id: 'profile', label: 'Profilim', icon: Award, activeClass: 'bg-gradient-to-r from-amber-300 to-orange-300 text-slate-950 shadow-lg shadow-amber-500/25' },
  { id: 'guide', label: 'İlaç Rehberi & Dozlar', icon: BookOpen, activeClass: 'bg-gradient-to-r from-violet-400 to-indigo-400 text-slate-950 shadow-lg shadow-violet-500/25' },
  { id: 'settings', label: 'Ayarlar', icon: Settings, activeClass: 'bg-gradient-to-r from-cyan-300 to-sky-300 text-slate-950 shadow-lg shadow-cyan-500/25' },
];

export default function App() {
  const [activeTab, setActiveTabRaw] = useState('simulator');
  const [idameResetKey, setIdameResetKey] = useState(0);
  const [visitedTabs, setVisitedTabs] = useState({ simulator: true });
  const [audioMuted, setAudioMuted] = useState(false);
  const [favIds, setFavIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('anestezi-favori-ilaclar') || '[]'); } catch { return []; }
  });

  useEffect(() => {
    try { localStorage.setItem('anestezi-favori-ilaclar', JSON.stringify(favIds)); } catch { /* yoksay */ }
  }, [favIds]);

  const setActiveTab = (tab) => {
    // Ayarlar dışındaki bir sekmeye geçilirse İdame oturumu sonraki açılışta sıfırlanır.
    if (activeTab === 'idame' && tab !== 'idame' && tab !== 'settings') {
      setIdameResetKey((k) => k + 1);
    }
    setVisitedTabs((v) => (v[tab] ? v : { ...v, [tab]: true }));
    setActiveTabRaw(tab);
  };

  const toggleFav = (id) => setFavIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div data-active-workspace={activeTab === 'simulator' ? 'acil' : activeTab} className="app-shell min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col antialiased selection:bg-cyan-500 selection:text-slate-950">
      <BackgroundDecor />

      <header className="app-header bg-slate-900/90 backdrop-blur-xl border-b border-cyan-500/30 px-4 py-3 sticky top-0 z-50 flex items-center justify-between shadow-2xl">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-tr from-cyan-500 via-teal-400 to-emerald-400 p-2 rounded-xl text-slate-950 font-black shadow-lg shadow-cyan-500/30">
            <Activity className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black tracking-widest bg-gradient-to-r from-cyan-400 via-teal-200 to-emerald-400 bg-clip-text text-transparent">
                ANESTEZİ KONSOLU
              </h1>
              <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                v2.5 EDU
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">İntraoperatif Vaka Simülatörü & İlaç Kabini</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setAudioMuted(!audioMuted)}
            type="button"
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center space-x-2 ${
              audioMuted
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300 shadow-lg shadow-emerald-500/10'
            }`}
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 animate-bounce" />}
            <span className="hidden sm:inline">{audioMuted ? 'Sessiz' : 'Monitör Bip Açık'}</span>
          </button>

          <nav className="app-nav flex items-center space-x-1 bg-slate-950/90 p-1 rounded-2xl border border-slate-800">
            {TABS.map(({ id, label, icon: Icon, activeClass }) => (
              <button
                key={id}
                aria-current={activeTab === id ? 'page' : undefined}
                onClick={() => setActiveTab(id)}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-black transition-all ${
                  activeTab === id ? activeClass : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="app-main flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 flex flex-col gap-6">
        {visitedTabs.simulator && (
          <div hidden={activeTab !== 'simulator'}>
            <WorkspaceTheme variant="acil"><AcilPage isActive={activeTab === 'simulator'} audioMuted={audioMuted} setAudioMuted={setAudioMuted} doseInfo={DOSE_INFO} /></WorkspaceTheme>
          </div>
        )}

        <Suspense fallback={<div className="p-8 text-center text-sm text-slate-400" role="status">Yükleniyor…</div>}>
          {visitedTabs.idame && (
            <div hidden={activeTab !== 'idame'}>
              <IdameSimulation key={idameResetKey} audioMuted={audioMuted} setAudioMuted={setAudioMuted} isActive={activeTab === 'idame'} />
            </div>
          )}
          {visitedTabs.realistic && (
            <div hidden={activeTab !== 'realistic'}>
              <WorkspaceTheme variant="idame"><RealisticPage isActive={activeTab === 'realistic'} audioMuted={audioMuted} doseInfo={DOSE_INFO} /></WorkspaceTheme>
            </div>
          )}
          {activeTab === 'profile' && <WorkspaceTheme variant="profile"><ProfileTab /></WorkspaceTheme>}
          {visitedTabs.guide && (
            <div hidden={activeTab !== 'guide'}>
              <WorkspaceTheme variant="guide"><DrugGuide
                drugs={ANESTHESIA_DRUG_CABINET}
                doseInfo={DOSE_INFO}
                simEffects={SIMULATED_DRUG_EFFECTS}
                scenarioMap={DRUG_SCENARIO_MAP}
                favIds={favIds}
                toggleFav={toggleFav}
                colors={DRUG_CATEGORY_COLORS}
                iconFor={categoryIcon}
              /></WorkspaceTheme>
            </div>
          )}
          {activeTab === 'settings' && <WorkspaceTheme variant="settings"><SettingsTab /></WorkspaceTheme>}
        </Suspense>
      </main>

      <footer className="bg-slate-900 border-t border-slate-800 py-3 px-4 text-center text-xs text-slate-500">
        Anestezi Teknikerliği Acil / İdame Simülatörü & İlaç Rehberi v2.5 EDU
      </footer>
    </div>
  );
}
