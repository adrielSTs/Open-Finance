import React, { useState, useEffect, useMemo } from 'react';
import {
  Menu,
  Plus,
  Download,
  Pencil,
  Check,
  X,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  Wallet,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  CATEGORIES,
  createInitialMonthLedger,
  createSampleDebts,
} from './data/categories';
import {
  AppView,
  CardPurchase,
  CategoryBreakdown,
  CategoryId,
  DebtItem,
  MonthLedger,
  VacationPlan,
} from './types/finance';
import {
  exportLedgerCSV,
  formatBRL,
  formatInputCurrency,
  formatMonthLabel,
  formatPercent,
  getCurrentMonthKey,
  parseCurrencyInput,
  shiftMonthKey,
} from './utils/formatters';
import { buildNextMonthLedger } from './utils/carryForward';
import { Sidebar } from './components/Sidebar';
import { SalaryAllocationBar } from './components/SalaryAllocationBar';
import { SpendingDonutChart } from './components/SpendingDonutChart';
import { QuickDebtForm, DebtModal } from './components/DebtForm';
import { DebtTable } from './components/DebtTable';
import { AnalyticsView } from './components/AnalyticsView';
import { InstallmentsView } from './components/InstallmentsView';
import { SimulatorView } from './components/SimulatorView';
import { VacationView } from './components/VacationView';
import { CardPurchasesDrawer } from './components/CardPurchasesDrawer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_KEY = 'saldoclaro_ledgers_v1';
const VACATION_STORAGE_KEY = 'saldoclaro_vacation_v1';

const VIEW_TITLES: Record<AppView, string> = {
  overview: 'Visão Geral',
  ledger: 'Dívidas e Contas',
  installments: 'Parcelamentos',
  analytics: 'Onde Gasto Mais',
  simulator: 'Simulador',
  vacation: 'Férias',
};

function loadInitialVacationPlan(): VacationPlan {
  try {
    const raw = localStorage.getItem(VACATION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as VacationPlan;
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.expenses)) {
        return {
          destination: typeof parsed.destination === 'string' ? parsed.destination : 'Minhas Férias',
          totalBudget: typeof parsed.totalBudget === 'number' ? parsed.totalBudget : 0,
          expenses: parsed.expenses,
        };
      }
    }
  } catch {
    // Fallback to clean empty vacation plan
  }
  return {
    destination: 'Minhas Férias',
    totalBudget: 0,
    expenses: [],
  };
}

function loadInitialLedgers(initialMonth: string): Record<string, MonthLedger> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, MonthLedger>;
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial sample
  }
  return {
    [initialMonth]: createInitialMonthLedger(initialMonth, true),
  };
}

export default function App() {
  const initialMonth = useMemo(() => getCurrentMonthKey(), []);
  const [ledgers, setLedgers] = useState<Record<string, MonthLedger>>(() =>
    loadInitialLedgers(initialMonth)
  );
  const [activeMonth, setActiveMonth] = useState<string>(initialMonth);
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Inline salary editor state
  const [editingSalary, setEditingSalary] = useState(false);
  const [salaryInput, setSalaryInput] = useState('');

  // Debt modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtItem | null>(null);

  // Card purchases drawer state
  const [drawerDebtId, setDrawerDebtId] = useState<string | null>(null);

  // Undo toast state
  const [undoBanner, setUndoBanner] = useState<{
    message: string;
    previousLedger: MonthLedger;
  } | null>(null);

  const [vacationPlan, setVacationPlan] = useState<VacationPlan>(() =>
    loadInitialVacationPlan()
  );

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ledgers));
    } catch {
      // Ignore quota errors silently
    }
  }, [ledgers]);

  // Persist independent vacation plan to its own localStorage key
  useEffect(() => {
    try {
      localStorage.setItem(VACATION_STORAGE_KEY, JSON.stringify(vacationPlan));
    } catch {
      // Ignore quota errors silently
    }
  }, [vacationPlan]);

  // Active month ledger with automatic inheritance of last known baseSalary
  const currentLedger: MonthLedger = useMemo(() => {
    if (ledgers[activeMonth]) {
      return ledgers[activeMonth];
    }
    const existingSalaries = Object.values(ledgers)
      .map((l) => l.baseSalary)
      .filter((s) => s > 0);
    const fallbackSalary = existingSalaries[0] ?? 0;
    return {
      monthKey: activeMonth,
      baseSalary: fallbackSalary,
      debts: [],
    };
  }, [ledgers, activeMonth]);

  const { baseSalary, debts } = currentLedger;

  // Core automatic calculations
  const totalDebts = useMemo(
    () => debts.reduce((sum, item) => sum + item.amount, 0),
    [debts]
  );

  const remainingSalary = baseSalary - totalDebts;
  const committedPct = baseSalary > 0 ? (totalDebts / baseSalary) * 100 : totalDebts > 0 ? 100 : 0;

  const paidCount = useMemo(
    () => debts.filter((d) => d.status === 'pago').length,
    [debts]
  );

  // Category breakdown ranked from highest to lowest spending
  const categoryBreakdown: CategoryBreakdown[] = useMemo(() => {
    const map = new Map<CategoryId, { total: number; count: number }>();
    for (const debt of debts) {
      const current = map.get(debt.category) ?? { total: 0, count: 0 };
      map.set(debt.category, {
        total: current.total + debt.amount,
        count: current.count + 1,
      });
    }

    const list: CategoryBreakdown[] = [];
    map.forEach((value, catId) => {
      const meta = CATEGORIES[catId] ?? CATEGORIES.outros;
      list.push({
        category: meta,
        total: value.total,
        count: value.count,
        percentOfDebts: totalDebts > 0 ? (value.total / totalDebts) * 100 : 0,
        percentOfSalary: baseSalary > 0 ? (value.total / baseSalary) * 100 : 0,
      });
    });

    return list.sort((a, b) => b.total - a.total);
  }, [debts, totalDebts, baseSalary]);

  const topCategory = categoryBreakdown[0] ?? null;

  // Update helper
  const updateCurrentLedger = (updater: (prev: MonthLedger) => MonthLedger) => {
    setLedgers((prev) => {
      const base = prev[activeMonth] ?? currentLedger;
      return {
        ...prev,
        [activeMonth]: updater(base),
      };
    });
  };

  // Salary handlers
  const startEditSalary = () => {
    setSalaryInput(baseSalary > 0 ? formatInputCurrency(baseSalary) : '');
    setEditingSalary(true);
  };

  const saveSalary = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const numeric = parseCurrencyInput(salaryInput);
    updateCurrentLedger((prev) => ({
      ...prev,
      baseSalary: numeric,
    }));
    setEditingSalary(false);
  };

  // Debt CRUD handlers
  const handleAddDebt = (newDebt: Omit<DebtItem, 'id' | 'createdAt'>) => {
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `debt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const created: DebtItem = {
      ...newDebt,
      id,
      createdAt: new Date().toISOString(),
    };

    updateCurrentLedger((prev) => ({
      ...prev,
      debts: [created, ...prev.debts],
    }));

    if (created.category === 'cartao' && created.amount === 0) {
      setDrawerDebtId(created.id);
    }
  };

  const handleSaveModalDebt = (
    debtData: Omit<DebtItem, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      updateCurrentLedger((prev) => ({
        ...prev,
        debts: prev.debts.map((item) =>
          item.id === existingId ? { ...item, ...debtData } : item
        ),
      }));
    } else {
      handleAddDebt(debtData);
    }
    setEditingDebt(null);
  };

  const handleUpdatePurchases = (debtId: string, purchases: CardPurchase[]) => {
    const sum =
      Math.round(purchases.reduce((acc, p) => acc + p.installmentAmount, 0) * 100) / 100;
    updateCurrentLedger((prev) => ({
      ...prev,
      debts: prev.debts.map((item) =>
        item.id === debtId
          ? {
              ...item,
              purchases,
              amount: sum,
            }
          : item
      ),
    }));
  };

  const handleToggleStatus = (id: string) => {
    updateCurrentLedger((prev) => ({
      ...prev,
      debts: prev.debts.map((item) =>
        item.id === id
          ? { ...item, status: item.status === 'pago' ? 'pendente' : 'pago' }
          : item
      ),
    }));
  };

  const handleDeleteDebt = (id: string) => {
    const target = debts.find((d) => d.id === id);
    const snapshot = { ...currentLedger, debts: [...currentLedger.debts] };

    updateCurrentLedger((prev) => ({
      ...prev,
      debts: prev.debts.filter((item) => item.id !== id),
    }));

    if (target) {
      setUndoBanner({
        message: `"${target.name}" (-${formatBRL(target.amount)}) removida.`,
        previousLedger: snapshot,
      });
    }
  };

  const handleClearMonth = () => {
    const snapshot = { ...currentLedger, debts: [...currentLedger.debts] };
    updateCurrentLedger((prev) => ({
      ...prev,
      debts: [],
    }));
    setSelectedCategory('all');
    setUndoBanner({
      message: `Todas as dívidas de ${formatMonthLabel(activeMonth)} foram removidas.`,
      previousLedger: snapshot,
    });
  };

  const handleLoadSample = () => {
    updateCurrentLedger((prev) => ({
      ...prev,
      baseSalary: prev.baseSalary > 0 ? prev.baseSalary : 5200,
      debts: createSampleDebts(),
    }));
    setSelectedCategory('all');
    setUndoBanner(null);
  };

  const handleUndo = () => {
    if (!undoBanner) return;
    const restored = undoBanner.previousLedger;
    setLedgers((prev) => ({
      ...prev,
      [restored.monthKey]: restored,
    }));
    setUndoBanner(null);
  };

  const previousMonthKey = useMemo(() => shiftMonthKey(activeMonth, -1), [activeMonth]);
  const previousLedger = ledgers[previousMonthKey];
  const canImportFromPrevious = Boolean(
    debts.length === 0 && previousLedger && previousLedger.debts.length > 0
  );

  const handleImportFromPrevious = () => {
    if (!previousLedger) return;
    const snapshot: MonthLedger = {
      ...currentLedger,
      debts: [...currentLedger.debts],
    };
    const result = buildNextMonthLedger(previousLedger, activeMonth);
    setLedgers((prev) => ({
      ...prev,
      [activeMonth]: {
        ...result.ledger,
        baseSalary: currentLedger.baseSalary > 0 ? currentLedger.baseSalary : result.ledger.baseSalary,
      },
    }));

    if (result.advancedPurchasesCount > 0 || result.recurringDebtsCount > 0) {
      setUndoBanner({
        message: `${formatMonthLabel(activeMonth)}: ${result.advancedPurchasesCount} parcela(s) avançada(s) e ${result.recurringDebtsCount} conta(s) fixa(s) importada(s) de ${formatMonthLabel(previousMonthKey)}.`,
        previousLedger: snapshot,
      });
    }
  };

  const handleShiftMonth = (delta: number) => {
    const targetMonth = shiftMonthKey(activeMonth, delta);
    let nextBanner: { message: string; previousLedger: MonthLedger } | null = null;

    if (delta > 0 && !ledgers[targetMonth]) {
      const sourceMonth = shiftMonthKey(targetMonth, -1);
      const sourceLedger = ledgers[sourceMonth] ?? (sourceMonth === activeMonth ? currentLedger : undefined);

      if (sourceLedger && sourceLedger.debts.length > 0) {
        const result = buildNextMonthLedger(sourceLedger, targetMonth);
        setLedgers((prev) => ({
          ...prev,
          [targetMonth]: result.ledger,
        }));

        if (result.advancedPurchasesCount > 0 || result.recurringDebtsCount > 0) {
          nextBanner = {
            message: `${formatMonthLabel(targetMonth)}: ${result.advancedPurchasesCount} parcela(s) avançada(s) e ${result.recurringDebtsCount} conta(s) fixa(s) copiada(s) automaticamente de ${formatMonthLabel(sourceMonth)}.`,
            previousLedger: {
              monthKey: targetMonth,
              baseSalary: result.ledger.baseSalary,
              debts: [],
            },
          };
        }
      }
    }

    setActiveMonth(targetMonth);
    setSelectedCategory('all');
    setEditingSalary(false);
    setDrawerDebtId(null);
    setUndoBanner(nextBanner);
  };

  const drawerDebt = useMemo(
    () => (drawerDebtId ? debts.find((d) => d.id === drawerDebtId) ?? null : null),
    [debts, drawerDebtId]
  );

  const handleExportCSV = () => {
    exportLedgerCSV(
      activeMonth,
      baseSalary,
      debts.map((d) => ({
        name: d.name,
        categoryLabel: (CATEGORIES[d.category] ?? CATEGORIES.outros).label,
        amount: d.amount,
        status: d.status,
        dueDay: d.dueDay,
        notes: d.notes,
      }))
    );
  };

  const balanceStatus =
    baseSalary <= 0 && totalDebts === 0
      ? { label: 'Aguardando salário', tone: 'text-neutral-400', icon: Wallet }
      : remainingSalary < 0
      ? { label: 'Saldo negativo', tone: 'text-red-400', icon: AlertTriangle }
      : committedPct > 85
      ? { label: 'Margem apertada', tone: 'text-emerald-400', icon: TrendingDown }
      : { label: 'Saldo positivo', tone: 'text-emerald-400', icon: TrendingUp };

  const BalanceIcon = balanceStatus.icon;

  return (
    <div className="min-h-screen flex bg-black text-white">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        onLoadSample={handleLoadSample}
        onClearMonth={handleClearMonth}
        debtCount={debts.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar: Row 1 (Menu/Title | Open Finance | Actions), Row 2 (Centered Month Switcher) */}
        <header className="bg-neutral-950 border-b border-neutral-800 px-3 sm:px-8 py-3 lg:sticky lg:top-0 z-30">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-1 text-neutral-400 hover:text-white hover:bg-neutral-900 rounded-lg cursor-pointer shrink-0"
                aria-label="Abrir menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              <span className="text-sm font-medium text-neutral-400 truncate hidden md:inline">
                {VIEW_TITLES[activeView]}
              </span>
            </div>

            <div className="justify-self-center">
              <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap leading-none">
                Open Finance
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 shrink-0">
              <PWAInstallButton variant="header" />
              {activeView !== 'vacation' && (
                <>
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    disabled={debts.length === 0 && baseSalary === 0}
                    className="h-9 px-3 text-xs font-medium text-white bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-colors hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Exportar CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingDebt(null);
                      setModalOpen(true);
                    }}
                    className="h-9 px-3 sm:px-4 text-xs font-semibold text-black bg-white hover:bg-neutral-200 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Nova Dívida</span>
                    <span className="sm:hidden">Nova</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-center pt-2.5">
            {activeView === 'vacation' ? (
              <span className="text-xs font-medium text-neutral-400 whitespace-nowrap">
                Organização de Férias (Separada)
              </span>
            ) : (
              <div
                className="flex items-center gap-1.5 sm:gap-2 bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-1"
                aria-label="Seleção de mês de referência"
              >
                <button
                  type="button"
                  onClick={() => handleShiftMonth(-1)}
                  className="p-1 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-md transition-colors cursor-pointer shrink-0"
                  aria-label="Mês anterior"
                  title="Mês anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs sm:text-sm font-semibold text-white whitespace-nowrap px-2 min-w-[126px] sm:min-w-[144px] text-center">
                  {formatMonthLabel(activeMonth)}
                </span>
                <button
                  type="button"
                  onClick={() => handleShiftMonth(1)}
                  className="p-1 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-md transition-colors cursor-pointer shrink-0"
                  aria-label="Avançar para o próximo mês"
                  title="Avançar para o próximo mês"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
          {/* Undo Notification Banner */}
          {activeView !== 'vacation' && undoBanner && (
            <div
              className="flex items-center justify-between gap-4 bg-white text-black px-4 py-3 rounded-xl text-xs sm:text-sm font-medium"
              role="status"
            >
              <span>{undoBanner.message}</span>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleUndo}
                  className="font-semibold text-black hover:text-neutral-700 underline underline-offset-2 cursor-pointer whitespace-nowrap"
                >
                  Desfazer
                </button>
                <button
                  type="button"
                  onClick={() => setUndoBanner(null)}
                  className="text-neutral-500 hover:text-black cursor-pointer"
                  aria-label="Fechar aviso"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Top Placement: Balanço do Salário (Round Globe) at the very top of Visão Geral */}
          {activeView === 'overview' && (
            <SalaryAllocationBar
              baseSalary={baseSalary}
              totalDebts={totalDebts}
              breakdown={categoryBreakdown}
            />
          )}

          {/* 4-Column KPI Strip */}
          {(activeView === 'overview' || activeView === 'ledger') && (
            <section aria-label="Resumo salarial do mês" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* KPI 1: Salário Base (Inline Editable) */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-neutral-400">
                    Salário Base
                  </span>
                  {!editingSalary && (
                    <button
                      type="button"
                      onClick={startEditSalary}
                      className="inline-flex items-center gap-1 text-xs font-medium text-white hover:text-neutral-300 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Pencil className="w-3 h-3" aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                  )}
                </div>

                {editingSalary ? (
                  <form onSubmit={saveSalary} className="mt-2 space-y-2">
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-neutral-400">
                        R$
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        autoFocus
                        aria-label="Valor do salário base"
                        value={salaryInput}
                        onChange={(e) => setSalaryInput(e.target.value)}
                        placeholder="0,00"
                        className="w-full h-9 pl-8 pr-2 text-sm font-mono tabular-nums bg-neutral-900 border border-white rounded-lg text-white focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="submit"
                        className="flex-1 h-8 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Salvar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingSalary(false)}
                        className="h-8 px-2.5 text-xs font-medium text-neutral-400 hover:bg-neutral-900 rounded-md cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="mt-2 text-2xl font-mono tabular-nums font-semibold text-white">
                      {formatBRL(baseSalary)}
                    </div>
                    <div className="mt-2 text-xs text-neutral-400">
                      {baseSalary > 0
                        ? 'Base mensal configurada'
                        : 'Clique em Editar para informar'}
                    </div>
                  </>
                )}
              </div>

              {/* KPI 2: Total em Dívidas (Red Negative) */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 flex flex-col justify-between">
                <div className="text-xs font-medium text-neutral-400">
                  Total em Dívidas
                </div>
                <div className="mt-2 text-2xl font-mono tabular-nums font-semibold text-red-400">
                  -{formatBRL(totalDebts)}
                </div>
                <div className="mt-2 text-xs text-neutral-400">
                  <span className="font-mono tabular-nums">{debts.length}</span>{' '}
                  {debts.length === 1 ? 'conta' : 'contas'}{' '}
                  <span aria-hidden="true">·</span>{' '}
                  <span className="font-mono tabular-nums">{paidCount}</span>{' '}
                  {paidCount === 1 ? 'paga' : 'pagas'}
                </div>
              </div>

              {/* KPI 3: Saldo Restante (Green Positive / Red Negative) */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-neutral-400">
                    Saldo Restante
                  </span>
                  <span className={`inline-flex items-center gap-1 text-xs font-medium ${balanceStatus.tone}`}>
                    <BalanceIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{balanceStatus.label}</span>
                  </span>
                </div>
                <div
                  className={`mt-2 text-2xl font-mono tabular-nums font-semibold ${
                    remainingSalary < 0
                      ? 'text-red-400'
                      : remainingSalary > 0
                      ? 'text-emerald-400'
                      : 'text-white'
                  }`}
                >
                  {formatBRL(remainingSalary)}
                </div>
                <div className="mt-2 text-xs text-neutral-400 font-mono tabular-nums">
                  {baseSalary > 0
                    ? `${formatPercent(Math.max(100 - committedPct, 0))} do salário livre`
                    : 'Salário menos dívidas'}
                </div>
              </div>

              {/* KPI 4: Onde Você Gasta Mais (#1 Category) */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-neutral-400">
                    Onde Gasta Mais
                  </span>
                  {topCategory && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCategory(
                          selectedCategory === topCategory.category.id
                            ? 'all'
                            : topCategory.category.id
                        )
                      }
                      className="text-xs font-medium text-white hover:text-neutral-300 underline underline-offset-2 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {selectedCategory === topCategory.category.id ? 'Ver todas' : 'Filtrar'}
                    </button>
                  )}
                </div>

                {topCategory ? (
                  <>
                    <div className="mt-2 text-lg font-semibold text-white truncate">
                      {topCategory.category.label}
                    </div>
                    <div className="mt-1 text-sm font-mono tabular-nums font-medium text-red-400">
                      -{formatBRL(topCategory.total)}{' '}
                      <span className="text-neutral-600" aria-hidden="true">·</span>{' '}
                      <span className="text-neutral-400 font-normal">
                        {formatPercent(topCategory.percentOfDebts)} das dívidas
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mt-2 text-lg font-semibold text-neutral-500">
                      Sem lançamentos
                    </div>
                    <div className="mt-1 text-xs text-neutral-400">
                      Adicione dívidas para identificar
                    </div>
                  </>
                )}
              </div>
            </section>
          )}

          {/* View Content */}
          {activeView === 'overview' && (
            <>
              {/* 2-Column Workspace: Quick Debt Form + Spending Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-5">
                  <QuickDebtForm onAdd={handleAddDebt} />
                </div>

                <div className="lg:col-span-7">
                  <SpendingDonutChart
                    breakdown={categoryBreakdown}
                    totalDebts={totalDebts}
                    baseSalary={baseSalary}
                    selectedCategory={selectedCategory}
                    onSelectCategory={setSelectedCategory}
                  />
                </div>
              </div>

              <DebtTable
                debts={debts}
                baseSalary={baseSalary}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onToggleStatus={handleToggleStatus}
                onEdit={(debt) => {
                  setEditingDebt(debt);
                  setModalOpen(true);
                }}
                onDelete={handleDeleteDebt}
                onOpenNewModal={() => {
                  setEditingDebt(null);
                  setModalOpen(true);
                }}
                onOpenCardDrawer={(debt) => setDrawerDebtId(debt.id)}
                canImportFromPrevious={canImportFromPrevious}
                previousMonthLabel={formatMonthLabel(previousMonthKey)}
                onImportFromPrevious={handleImportFromPrevious}
                compact
              />
            </>
          )}

          {activeView === 'ledger' && (
            <DebtTable
              debts={debts}
              baseSalary={baseSalary}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onToggleStatus={handleToggleStatus}
              onEdit={(debt) => {
                setEditingDebt(debt);
                setModalOpen(true);
              }}
              onDelete={handleDeleteDebt}
              onOpenNewModal={() => {
                setEditingDebt(null);
                setModalOpen(true);
              }}
              onOpenCardDrawer={(debt) => setDrawerDebtId(debt.id)}
              canImportFromPrevious={canImportFromPrevious}
              previousMonthLabel={formatMonthLabel(previousMonthKey)}
              onImportFromPrevious={handleImportFromPrevious}
            />
          )}

          {activeView === 'installments' && (
            <InstallmentsView
              debts={debts}
              monthKey={activeMonth}
              onOpenCardDrawer={(debt) => setDrawerDebtId(debt.id)}
              onUpdatePurchases={handleUpdatePurchases}
              onOpenNewCardModal={() => {
                setEditingDebt(null);
                setModalOpen(true);
              }}
            />
          )}

          {activeView === 'analytics' && (
            <AnalyticsView
              baseSalary={baseSalary}
              totalDebts={totalDebts}
              debts={debts}
              breakdown={categoryBreakdown}
            />
          )}

          {activeView === 'simulator' && (
            <SimulatorView
              baseSalary={baseSalary}
              totalDebts={totalDebts}
              onAddRealDebt={handleAddDebt}
            />
          )}

          {activeView === 'vacation' && (
            <VacationView
              plan={vacationPlan}
              onUpdatePlan={setVacationPlan}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Debt Modal */}
      <DebtModal
        isOpen={modalOpen}
        editingDebt={editingDebt}
        onClose={() => {
          setModalOpen(false);
          setEditingDebt(null);
        }}
        onSave={handleSaveModalDebt}
      />

      {/* Credit Card Purchases Drawer */}
      <CardPurchasesDrawer
        debt={drawerDebt}
        monthKey={activeMonth}
        onClose={() => setDrawerDebtId(null)}
        onUpdatePurchases={handleUpdatePurchases}
        onGoToInstallments={() => setActiveView('installments')}
      />

      <OfflineIndicator />
    </div>
  );
}
