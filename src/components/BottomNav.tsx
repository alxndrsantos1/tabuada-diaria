import { BarChart3, Dumbbell, Grid3x3 } from 'lucide-react';

export type AppTab = 'train' | 'map' | 'history';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  const items: Array<{ id: AppTab; label: string; icon: typeof Dumbbell }> = [
    { id: 'train', label: 'Treinar', icon: Dumbbell },
    { id: 'map', label: 'Mapa 10×10', icon: Grid3x3 },
    { id: 'history', label: 'Histórico', icon: BarChart3 },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t-2 border-slate-200">
      <div className="max-w-lg mx-auto px-4 h-16 grid grid-cols-3 gap-2 items-center">
        {items.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 py-2 px-3 rounded-2xl border-2 font-extrabold text-xs sm:text-sm transition-all ${
                active
                  ? 'bg-sky-50 border-[#1CB0F6] text-[#0B84C4]'
                  : 'border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
