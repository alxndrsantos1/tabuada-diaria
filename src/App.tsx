import { useState } from 'react';
import { BottomNav, type AppTab } from './components/BottomNav';
import { DashboardView } from './components/DashboardView';
import { GoogleSetupModal } from './components/GoogleSetupModal';
import { HistoryProfileView } from './components/HistoryProfileView';
import { MasteryMapView } from './components/MasteryMapView';
import { PracticeArena } from './components/PracticeArena';
import { TopBar } from './components/TopBar';
import { AppProvider, useApp } from './context/AppContext';
import type { TrainingMode } from './types/app';

interface ActiveSessionConfig {
  key: number;
  mode: TrainingMode;
  customTables?: number[];
}

function AppShell() {
  const { showGoogleSetupModal, setShowGoogleSetupModal } = useApp();
  const [activeTab, setActiveTab] = useState<AppTab>('train');
  const [activeSession, setActiveSession] = useState<ActiveSessionConfig | null>(
    null
  );

  const handleStartPractice = (mode: TrainingMode, customTables?: number[]) => {
    setActiveSession({
      key: Date.now(),
      mode,
      customTables,
    });
  };

  if (activeSession) {
    return (
      <PracticeArena
        key={activeSession.key}
        mode={activeSession.mode}
        customTables={activeSession.customTables}
        onExit={() => setActiveSession(null)}
        onRestart={(mode, tables) =>
          setActiveSession({ key: Date.now(), mode, customTables: tables })
        }
      />
    );
  }

  return (
    <div className="min-h-dvh bg-[#F4F1EA] flex flex-col">
      <TopBar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-6 pb-20 sm:pb-10">
        {activeTab === 'train' && (
          <DashboardView onStartPractice={handleStartPractice} />
        )}
        {activeTab === 'map' && (
          <MasteryMapView onStartPractice={handleStartPractice} />
        )}
        {activeTab === 'history' && <HistoryProfileView />}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <GoogleSetupModal
        open={showGoogleSetupModal}
        onClose={() => setShowGoogleSetupModal(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
