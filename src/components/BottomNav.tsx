export type AppTab = 'train' | 'map' | 'history';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  const items: Array<{ id: AppTab; label: string }> = [
    { id: 'train', label: 'Treino' },
    { id: 'map', label: 'Tábua' },
    { id: 'history', label: 'Progresso' },
  ];

  return (
    <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-[#F4F1EA]/95 backdrop-blur-md border-t border-[#E2DDD2] px-4 py-2">
      <div className="grid grid-cols-3 gap-1.5 bg-[#EAE5DC] p-1 rounded-xl border border-[#DDD7CA]">
        {items.map(({ id, label }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`py-2 rounded-lg text-xs font-semibold transition-all ${
                active
                  ? 'bg-white text-[#181715] shadow-2xs'
                  : 'text-[#6B665C]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
