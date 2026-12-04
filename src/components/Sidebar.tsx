import {
  LayoutDashboard,
  ListOrdered,
  PieChart,
  CalendarClock,
  Calculator,
  Plane,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { AppView } from '../types/finance';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onLoadSample: () => void;
  onClearMonth: () => void;
  debtCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Visão Geral', icon: LayoutDashboard },
  { id: 'ledger', label: 'Dívidas e Contas', icon: ListOrdered },
  { id: 'installments', label: 'Parcelamentos', icon: CalendarClock },
  { id: 'analytics', label: 'Onde Gasto Mais', icon: PieChart },
  { id: 'simulator', label: 'Simulador', icon: Calculator },
];

export function Sidebar({
  activeView,
  onSelectView,
  onLoadSample,
  onClearMonth,
  debtCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sidebarContent = (
    <div className="flex flex-col h-full bg-neutral-950 border-r border-neutral-800 w-64">
      {/* Brand Zone */}
      <div className="h-[88px] px-6 flex items-center justify-between border-b border-neutral-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/pwa-512x512.png"
            alt="Open Finance"
            className="w-8 h-8 rounded-lg object-cover border border-neutral-800 shrink-0"
          />
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            Open Finance
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-900 cursor-pointer"
          aria-label="Fechar menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Navegação principal">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-white text-black'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}

        <div className="pt-3 mt-3 border-t border-neutral-800">
          <div className="px-3 pb-1.5 text-[11px] font-medium text-neutral-500">
            Área Separada
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectView('vacation');
              onCloseMobile();
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'vacation'
                ? 'bg-white text-black'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
            }`}
          >
            <Plane className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Férias</span>
          </button>
        </div>
      </nav>

      {/* Quiet Data Actions Footer */}
      <div className="p-4 border-t border-neutral-800 space-y-2">
        <PWAInstallButton variant="sidebar" />
        <button
          type="button"
          onClick={onLoadSample}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-neutral-400 hover:text-white hover:bg-neutral-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Preencher Exemplo</span>
        </button>
        <button
          type="button"
          onClick={onClearMonth}
          disabled={debtCount === 0}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-950/60 disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Zerar Dívidas do Mês</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
