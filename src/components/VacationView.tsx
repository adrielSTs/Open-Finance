import React, { useState, useMemo } from 'react';
import {
  Plane,
  BedDouble,
  Utensils,
  Camera,
  Car,
  ShoppingBag,
  Tag,
  Pencil,
  Check,
  X,
  Plus,
  Trash2,
  RotateCcw,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import {
  VacationCategoryId,
  VacationExpenseItem,
  VacationExpenseStatus,
  VacationPlan,
} from '../types/finance';
import {
  formatBRL,
  formatInputCurrency,
  formatPercent,
  parseCurrencyInput,
} from '../utils/formatters';

interface VacationCategoryMeta {
  id: VacationCategoryId;
  label: string;
  shortLabel: string;
  color: string;
  icon: typeof Plane;
}

const VACATION_CATEGORIES: Record<VacationCategoryId, VacationCategoryMeta> = {
  passagem: {
    id: 'passagem',
    label: 'Passagens Aéreas / Ônibus',
    shortLabel: 'Passagens',
    color: '#2563EB',
    icon: Plane,
  },
  hospedagem: {
    id: 'hospedagem',
    label: 'Hospedagem e Hotel',
    shortLabel: 'Hospedagem',
    color: '#7C3AED',
    icon: BedDouble,
  },
  alimentacao: {
    id: 'alimentacao',
    label: 'Alimentação na Viagem',
    shortLabel: 'Alimentação',
    color: '#059669',
    icon: Utensils,
  },
  passeios: {
    id: 'passeios',
    label: 'Passeios e Ingressos',
    shortLabel: 'Passeios',
    color: '#EA580C',
    icon: Camera,
  },
  transporte: {
    id: 'transporte',
    label: 'Transporte Local / Combustível',
    shortLabel: 'Transporte',
    color: '#0891B2',
    icon: Car,
  },
  compras: {
    id: 'compras',
    label: 'Compras e Extras',
    shortLabel: 'Compras',
    color: '#E11D48',
    icon: ShoppingBag,
  },
  outros: {
    id: 'outros',
    label: 'Outros Gastos',
    shortLabel: 'Outros',
    color: '#D97706',
    icon: Tag,
  },
};

const VACATION_CATEGORY_LIST = Object.values(VACATION_CATEGORIES);

function createSampleVacationPlan(): VacationPlan {
  const now = new Date().toISOString();
  return {
    destination: 'Viagem de Férias',
    totalBudget: 4500,
    expenses: [
      {
        id: 'vac-sample-1',
        name: 'Passagens ida e volta',
        amount: 1250,
        category: 'passagem',
        status: 'pago',
        notes: 'Já emitido com bagagem',
        createdAt: now,
      },
      {
        id: 'vac-sample-2',
        name: 'Diárias da pousada',
        amount: 1400,
        category: 'hospedagem',
        status: 'planejado',
        notes: '5 diárias com café da manhã',
        createdAt: now,
      },
      {
        id: 'vac-sample-3',
        name: 'Restaurantes e lanches',
        amount: 750,
        category: 'alimentacao',
        status: 'planejado',
        createdAt: now,
      },
      {
        id: 'vac-sample-4',
        name: 'Passeios turísticos',
        amount: 450,
        category: 'passeios',
        status: 'planejado',
        createdAt: now,
      },
    ],
  };
}

interface VacationViewProps {
  plan: VacationPlan;
  onUpdatePlan: (updater: (prev: VacationPlan) => VacationPlan) => void;
}

export function VacationView({ plan, onUpdatePlan }: VacationViewProps) {
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');

  const [editingDestination, setEditingDestination] = useState(false);
  const [destinationInput, setDestinationInput] = useState(plan.destination);

  // Add expense form state
  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<VacationCategoryId>('passagem');
  const [status, setStatus] = useState<VacationExpenseStatus>('planejado');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Editing existing expense state
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmountText, setEditAmountText] = useState('');
  const [editCategory, setEditCategory] = useState<VacationCategoryId>('passagem');
  const [editNotes, setEditNotes] = useState('');

  // Filter state
  const [selectedCategory, setSelectedCategory] = useState<VacationCategoryId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | VacationExpenseStatus>('all');

  const totalBudget = plan.totalBudget;
  const expenses = plan.expenses;

  const totalPlanned = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses]
  );

  const totalPaid = useMemo(
    () => expenses.filter((e) => e.status === 'pago').reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const totalPending = totalPlanned - totalPaid;
  const remainingVacation = totalBudget - totalPlanned;
  const isNegative = remainingVacation < 0;

  const freePct =
    totalBudget > 0 ? Math.max(0, Math.min(100, (remainingVacation / totalBudget) * 100)) : 0;
  const usedPct =
    totalBudget > 0
      ? Math.max(0, Math.min(100, (totalPlanned / totalBudget) * 100))
      : totalPlanned > 0
      ? 100
      : 0;

  const breakdown = useMemo(() => {
    const map = new Map<VacationCategoryId, { total: number; count: number }>();
    for (const item of expenses) {
      const current = map.get(item.category) ?? { total: 0, count: 0 };
      map.set(item.category, {
        total: current.total + item.amount,
        count: current.count + 1,
      });
    }

    const list: Array<{
      meta: VacationCategoryMeta;
      total: number;
      count: number;
      percentOfTotal: number;
      percentOfBudget: number;
    }> = [];

    map.forEach((value, catId) => {
      const meta = VACATION_CATEGORIES[catId] ?? VACATION_CATEGORIES.outros;
      list.push({
        meta,
        total: value.total,
        count: value.count,
        percentOfTotal: totalPlanned > 0 ? (value.total / totalPlanned) * 100 : 0,
        percentOfBudget: totalBudget > 0 ? (value.total / totalBudget) * 100 : 0,
      });
    });

    return list.sort((a, b) => b.total - a.total);
  }, [expenses, totalPlanned, totalBudget]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      return true;
    });
  }, [expenses, selectedCategory, statusFilter]);

  // SVG Globe math (same clear green/red globe visual as Balanço do Salário)
  const globeSize = 232;
  const globeStroke = 26;
  const globeRadius = (globeSize - globeStroke) / 2;
  const globeCircumference = 2 * Math.PI * globeRadius;
  const globeRef =
    totalBudget > 0 ? Math.max(totalBudget, totalPlanned) : Math.max(totalPlanned, 1);
  const greenLength = remainingVacation > 0 ? (remainingVacation / globeRef) * globeCircumference : 0;
  const redLength = totalPlanned > 0 ? (totalPlanned / globeRef) * globeCircumference : 0;

  // SVG Donut math for category breakdown
  const donutSize = 188;
  const donutStroke = 24;
  const donutRadius = (donutSize - donutStroke) / 2;
  const donutCircumference = 2 * Math.PI * donutRadius;

  let cumulativePct = 0;
  const donutSegments = breakdown.map((item) => {
    const fraction = totalPlanned > 0 ? item.total / totalPlanned : 0;
    const dashLength = fraction * donutCircumference;
    const dashOffset = -cumulativePct * donutCircumference;
    cumulativePct += fraction;
    return {
      ...item,
      dashLength,
      dashOffset,
    };
  });

  // Handlers
  const startEditBudget = () => {
    setBudgetInput(totalBudget > 0 ? formatInputCurrency(totalBudget) : '');
    setEditingBudget(true);
  };

  const saveBudget = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const numeric = parseCurrencyInput(budgetInput);
    onUpdatePlan((prev) => ({
      ...prev,
      totalBudget: numeric,
    }));
    setEditingBudget(false);
  };

  const saveDestination = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    onUpdatePlan((prev) => ({
      ...prev,
      destination: destinationInput.trim() || 'Minhas Férias',
    }));
    setEditingDestination(false);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const amount = parseCurrencyInput(amountText);

    if (!trimmed) {
      setFormError('Informe o nome do gasto de férias.');
      return;
    }
    if (amount <= 0) {
      setFormError('Informe um valor maior que zero.');
      return;
    }

    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `vac-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const created: VacationExpenseItem = {
      id,
      name: trimmed,
      amount,
      category,
      status,
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    onUpdatePlan((prev) => ({
      ...prev,
      expenses: [created, ...prev.expenses],
    }));

    setName('');
    setAmountText('');
    setNotes('');
    setFormError('');
  };

  const handleToggleExpenseStatus = (id: string) => {
    onUpdatePlan((prev) => ({
      ...prev,
      expenses: prev.expenses.map((item) =>
        item.id === id
          ? { ...item, status: item.status === 'pago' ? 'planejado' : 'pago' }
          : item
      ),
    }));
  };

  const handleDeleteExpense = (id: string) => {
    onUpdatePlan((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((item) => item.id !== id),
    }));
  };

  const startEditExpense = (item: VacationExpenseItem) => {
    setEditingExpenseId(item.id);
    setEditName(item.name);
    setEditAmountText(formatInputCurrency(item.amount));
    setEditCategory(item.category);
    setEditNotes(item.notes ?? '');
  };

  const saveEditExpense = (id: string) => {
    const trimmed = editName.trim();
    const amount = parseCurrencyInput(editAmountText);
    if (!trimmed || amount <= 0) return;

    onUpdatePlan((prev) => ({
      ...prev,
      expenses: prev.expenses.map((item) =>
        item.id === id
          ? {
              ...item,
              name: trimmed,
              amount,
              category: editCategory,
              notes: editNotes.trim() || undefined,
            }
          : item
      ),
    }));
    setEditingExpenseId(null);
  };

  const handleLoadSample = () => {
    const sample = createSampleVacationPlan();
    onUpdatePlan(() => sample);
    setDestinationInput(sample.destination);
    setSelectedCategory('all');
    setStatusFilter('all');
  };

  const handleClearAll = () => {
    onUpdatePlan((prev) => ({
      ...prev,
      expenses: [],
    }));
    setSelectedCategory('all');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Top Globe Balance Card: Balanço das Férias */}
      <section
        aria-label="Balanço das Férias"
        className="bg-neutral-950 border border-neutral-800 rounded-xl p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2">
              {editingDestination ? (
                <form onSubmit={saveDestination} className="flex items-center gap-2">
                  <input
                    type="text"
                    autoFocus
                    aria-label="Nome ou destino das férias"
                    value={destinationInput}
                    onChange={(e) => setDestinationInput(e.target.value)}
                    placeholder="Ex: Férias na Praia"
                    className="h-8 px-2.5 text-sm font-semibold bg-neutral-900 border border-white rounded-lg text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-8 px-2.5 bg-white text-black text-xs font-semibold rounded-md cursor-pointer"
                  >
                    Salvar
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingDestination(false)}
                    className="h-8 px-2 text-neutral-400 hover:text-white text-xs cursor-pointer"
                  >
                    Cancelar
                  </button>
                </form>
              ) : (
                <>
                  <h2 className="text-base font-semibold text-white">
                    {plan.destination || 'Minhas Férias'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setDestinationInput(plan.destination || 'Minhas Férias');
                      setEditingDestination(true);
                    }}
                    className="p-1 text-neutral-400 hover:text-white rounded cursor-pointer"
                    aria-label="Editar nome da viagem"
                    title="Editar nome da viagem"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              Planejamento independente · os valores aqui não alteram suas dívidas mensais
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-neutral-900 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exemplo</span>
            </button>
            {expenses.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-400 hover:bg-red-950/60 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Limpar Gastos</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-14 py-1">
          {/* Round Globe Chart */}
          <div className="relative w-[232px] h-[232px] shrink-0">
            <svg
              width={globeSize}
              height={globeSize}
              viewBox={`0 0 ${globeSize} ${globeSize}`}
              className="-rotate-90"
              role="img"
              aria-label="Gráfico redondo do orçamento das férias com saldo livre no centro"
            >
              <circle
                cx={globeSize / 2}
                cy={globeSize / 2}
                r={globeRadius}
                fill="none"
                stroke="#171717"
                strokeWidth={globeStroke}
              />

              {greenLength > 0 && (
                <circle
                  cx={globeSize / 2}
                  cy={globeSize / 2}
                  r={globeRadius}
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth={globeStroke}
                  strokeDasharray={`${greenLength} ${globeCircumference}`}
                  strokeDashoffset={0}
                  className="transition-all duration-300"
                />
              )}

              {redLength > 0 && (
                <circle
                  cx={globeSize / 2}
                  cy={globeSize / 2}
                  r={globeRadius}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth={globeStroke}
                  strokeDasharray={`${redLength} ${globeCircumference}`}
                  strokeDashoffset={-greenLength}
                  className="transition-all duration-300"
                />
              )}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
              <span className="text-[11px] font-medium text-neutral-400">
                {isNegative ? 'Excede o Valor' : 'Saldo das Férias'}
              </span>
              <span
                className={`text-xl font-mono tabular-nums font-bold mt-1 ${
                  isNegative
                    ? 'text-red-400'
                    : remainingVacation > 0
                    ? 'text-emerald-400'
                    : 'text-white'
                }`}
              >
                {formatBRL(remainingVacation)}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-neutral-400 mt-1">
                {totalBudget > 0
                  ? isNegative
                    ? `Excede em ${formatPercent(usedPct - 100)}`
                    : `${formatPercent(freePct)} livre`
                  : 'Defina o valor'}
              </span>
            </div>
          </div>

          {/* Right Side Numerical Summary */}
          <div className="w-full max-w-sm space-y-4">
            <div className="pb-3 border-b border-neutral-800">
              <div className="flex items-center justify-between text-xs text-neutral-400">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                  <span>Saldo Disponível (Livre)</span>
                </span>
                <span className="font-mono tabular-nums">{formatPercent(freePct)}</span>
              </div>
              <div className="text-xl font-mono tabular-nums font-semibold text-emerald-400 mt-1">
                {remainingVacation > 0 ? formatBRL(remainingVacation) : formatBRL(0)}
              </div>
            </div>

            <div className="pb-3 border-b border-neutral-800">
              <div className="flex items-center justify-between text-xs text-neutral-400">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" aria-hidden="true" />
                  <span>Total de Gastos das Férias</span>
                </span>
                <span className="font-mono tabular-nums">{formatPercent(usedPct)}</span>
              </div>
              <div className="text-xl font-mono tabular-nums font-semibold text-red-400 mt-1">
                -{formatBRL(totalPlanned)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-neutral-400 block">Já pago</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-400 mt-0.5 block">
                  {formatBRL(totalPaid)}
                </span>
              </div>
              <div>
                <span className="text-neutral-400 block">Falta pagar</span>
                <span className="font-mono tabular-nums font-semibold text-white mt-0.5 block">
                  {formatBRL(totalPending)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Column KPI Strip */}
      <section aria-label="Resumo financeiro das férias" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Valor Total das Férias (Inline Editable) */}
        <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-400">
              Valor das Férias (Orçamento)
            </span>
            {!editingBudget && (
              <button
                type="button"
                onClick={startEditBudget}
                className="inline-flex items-center gap-1 text-xs font-medium text-white hover:text-neutral-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
                <span>Editar</span>
              </button>
            )}
          </div>

          {editingBudget ? (
            <form onSubmit={saveBudget} className="mt-2 space-y-2">
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-neutral-400">
                  R$
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  autoFocus
                  aria-label="Valor total disponível para férias"
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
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
                  onClick={() => setEditingBudget(false)}
                  className="h-8 px-2.5 text-xs font-medium text-neutral-400 hover:bg-neutral-900 rounded-md cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="mt-2 text-2xl font-mono tabular-nums font-semibold text-white">
                {formatBRL(totalBudget)}
              </div>
              <div className="mt-2 text-xs text-neutral-400">
                {totalBudget > 0
                  ? 'Valor separado para as férias'
                  : 'Clique em Editar para informar o valor'}
              </div>
            </>
          )}
        </div>

        {/* Total Planejado */}
        <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="text-xs font-medium text-neutral-400">
            Gastos Planejados das Férias
          </div>
          <div className="mt-2 text-2xl font-mono tabular-nums font-semibold text-red-400">
            -{formatBRL(totalPlanned)}
          </div>
          <div className="mt-2 text-xs text-neutral-400">
            <span className="font-mono tabular-nums">{expenses.length}</span>{' '}
            {expenses.length === 1 ? 'item' : 'itens'} ·{' '}
            <span className="font-mono tabular-nums">
              {expenses.filter((e) => e.status === 'pago').length}
            </span>{' '}
            {expenses.filter((e) => e.status === 'pago').length === 1 ? 'pago' : 'pagos'}
          </div>
        </div>

        {/* Saldo Restante das Férias */}
        <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="text-xs font-medium text-neutral-400">
            Saldo Restante das Férias
          </div>
          <div
            className={`mt-2 text-2xl font-mono tabular-nums font-semibold ${
              isNegative
                ? 'text-red-400'
                : remainingVacation > 0
                ? 'text-emerald-400'
                : 'text-white'
            }`}
          >
            {formatBRL(remainingVacation)}
          </div>
          <div className="mt-2 text-xs text-neutral-400 font-mono tabular-nums">
            {totalBudget > 0
              ? isNegative
                ? `Ultrapassou o orçamento em ${formatBRL(Math.abs(remainingVacation))}`
                : `${formatPercent(freePct)} do valor das férias livre`
              : 'Orçamento menos gastos'}
          </div>
        </div>
      </section>

      {/* 2-Column Workspace: Add Vacation Expense + Colorful Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Form Card */}
        <div className="lg:col-span-5 bg-neutral-950 border border-neutral-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="mb-4">
              <h3 className="text-base font-semibold text-white">
                Adicionar Gasto das Férias
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Subtraído automaticamente do valor reservado para a viagem
              </p>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-3.5">
              <div>
                <label htmlFor="vac-name" className="block text-xs font-medium text-neutral-300 mb-1">
                  Nome do gasto
                </label>
                <input
                  id="vac-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Hotel, Passagem, Almoço..."
                  className="w-full h-10 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vac-amount" className="block text-xs font-medium text-neutral-300 mb-1">
                    Valor (R$)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-neutral-400">
                      R$
                    </span>
                    <input
                      id="vac-amount"
                      type="text"
                      inputMode="decimal"
                      value={amountText}
                      onChange={(e) => setAmountText(e.target.value)}
                      placeholder="0,00"
                      className="w-full h-10 pl-9 pr-3 text-sm font-mono tabular-nums bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="vac-category" className="block text-xs font-medium text-neutral-300 mb-1">
                    Categoria
                  </label>
                  <select
                    id="vac-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as VacationCategoryId)}
                    className="w-full h-10 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
                  >
                    {VACATION_CATEGORY_LIST.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vac-status" className="block text-xs font-medium text-neutral-300 mb-1">
                    Situação
                  </label>
                  <select
                    id="vac-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as VacationExpenseStatus)}
                    className="w-full h-10 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
                  >
                    <option value="planejado">Planejado (a pagar)</option>
                    <option value="pago">Já pago</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="vac-notes" className="block text-xs font-medium text-neutral-300 mb-1">
                    Observação (opcional)
                  </label>
                  <input
                    id="vac-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: 3 diárias"
                    className="w-full h-10 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
                  />
                </div>
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-400" role="alert">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-10 px-4 bg-white hover:bg-neutral-200 text-black text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Adicionar às Férias</span>
              </button>
            </form>
          </div>
        </div>

        {/* Spending Breakdown Donut Card */}
        <div className="lg:col-span-7 bg-neutral-950 border border-neutral-800 rounded-xl p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h3 className="text-base font-semibold text-white">
                Onde Vai Gastar Mais nas Férias
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Distribuição colorida por categoria da viagem
              </p>
            </div>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-medium text-white hover:text-neutral-300 underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Limpar filtro
              </button>
            )}
          </div>

          {breakdown.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <div className="w-12 h-12 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-400 mb-3">
                <Plane className="w-6 h-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-neutral-200">
                Nenhum gasto de férias cadastrado ainda
              </p>
              <p className="text-xs text-neutral-400 mt-1 max-w-xs">
                Adicione passagens, hospedagem ou passeios ao lado para ver onde o orçamento das férias está concentrado.
              </p>
            </div>
          ) : (
            <div className="flex flex-col xl:flex-row gap-6 items-center xl:items-start flex-1">
              <div className="shrink-0 flex flex-col items-center justify-center">
                <div className="relative w-[188px] h-[188px]">
                  <svg
                    width={donutSize}
                    height={donutSize}
                    viewBox={`0 0 ${donutSize} ${donutSize}`}
                    className="-rotate-90"
                    role="img"
                    aria-label="Gráfico de gastos das férias por categoria"
                  >
                    <circle
                      cx={donutSize / 2}
                      cy={donutSize / 2}
                      r={donutRadius}
                      fill="none"
                      stroke="#171717"
                      strokeWidth={donutStroke}
                    />
                    {donutSegments.map((seg) => {
                      const isDimmed =
                        selectedCategory !== 'all' && selectedCategory !== seg.meta.id;
                      return (
                        <circle
                          key={seg.meta.id}
                          cx={donutSize / 2}
                          cy={donutSize / 2}
                          r={donutRadius}
                          fill="none"
                          stroke={seg.meta.color}
                          strokeWidth={donutStroke}
                          strokeDasharray={`${seg.dashLength} ${donutCircumference}`}
                          strokeDashoffset={seg.dashOffset}
                          opacity={isDimmed ? 0.25 : 1}
                          className="cursor-pointer transition-opacity duration-200"
                          onClick={() =>
                            setSelectedCategory(
                              selectedCategory === seg.meta.id ? 'all' : seg.meta.id
                            )
                          }
                        />
                      );
                    })}
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pointer-events-none">
                    <span className="text-[11px] font-medium text-neutral-400">
                      Total Férias
                    </span>
                    <span className="text-base font-mono tabular-nums font-bold text-red-400 mt-0.5">
                      -{formatBRL(totalPlanned)}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-neutral-400 mt-0.5">
                      {breakdown.length} {breakdown.length === 1 ? 'categoria' : 'categorias'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="w-full flex-1 min-w-0 space-y-2">
                {breakdown.map((item, idx) => {
                  const Icon = item.meta.icon;
                  const isSelected = selectedCategory === item.meta.id;
                  return (
                    <button
                      key={item.meta.id}
                      type="button"
                      onClick={() =>
                        setSelectedCategory(isSelected ? 'all' : item.meta.id)
                      }
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-neutral-900 border-white/40'
                          : 'bg-neutral-950 border-neutral-800/80 hover:bg-neutral-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xs font-mono tabular-nums font-medium text-neutral-500 w-4 shrink-0">
                            {idx + 1}
                          </span>
                          <span
                            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: `${item.meta.color}22`,
                              color: item.meta.color,
                              border: `1px solid ${item.meta.color}44`,
                            }}
                          >
                            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {item.meta.label}
                            </div>
                            <div className="text-[11px] text-neutral-400 font-mono tabular-nums">
                              {item.count} {item.count === 1 ? 'item' : 'itens'}
                              {totalBudget > 0 && ` · ${formatPercent(item.percentOfBudget)} do orçamento`}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-xs font-mono tabular-nums font-semibold text-red-400">
                            -{formatBRL(item.total)}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-neutral-400">
                            {formatPercent(item.percentOfTotal)}
                          </div>
                        </div>
                      </div>

                      <div className="mt-2 h-1.5 w-full bg-neutral-900 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(item.percentOfTotal, 100)}%`,
                            backgroundColor: item.meta.color,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Vacation Expense List */}
      <section
        aria-label="Lista de gastos das férias"
        className="bg-neutral-950 border border-neutral-800 rounded-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-neutral-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">
              Lista de Gastos das Férias
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              Controle o que já foi pago e o que ainda está planejado para a viagem
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-neutral-900 border border-neutral-800 rounded-lg self-start sm:self-auto">
            {(['all', 'planejado', 'pago'] as const).map((st) => {
              const active = statusFilter === st;
              const label =
                st === 'all' ? 'Todos' : st === 'planejado' ? 'Planejados' : 'Pagos';
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-3">
            <p className="text-sm text-neutral-400">
              {expenses.length === 0
                ? 'Você ainda não lançou nenhum gasto de férias.'
                : 'Nenhum gasto encontrado com os filtros selecionados.'}
            </p>
            {expenses.length === 0 && (
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-black bg-white hover:bg-neutral-200 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Preencher Exemplo de Férias</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-neutral-800/80">
            {filteredExpenses.map((item) => {
              const meta = VACATION_CATEGORIES[item.category] ?? VACATION_CATEGORIES.outros;
              const Icon = meta.icon;
              const isPaid = item.status === 'pago';
              const isEditing = editingExpenseId === item.id;

              if (isEditing) {
                return (
                  <div key={item.id} className="px-6 py-4 bg-neutral-900/50">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] text-neutral-400 mb-1">Nome</label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full h-9 px-2.5 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-neutral-400 mb-1">Valor (R$)</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={editAmountText}
                          onChange={(e) => setEditAmountText(e.target.value)}
                          className="w-full h-9 px-2.5 text-sm font-mono tabular-nums bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-white"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] text-neutral-400 mb-1">Categoria</label>
                        <select
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value as VacationCategoryId)}
                          className="w-full h-9 px-2.5 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-white"
                        >
                          {VACATION_CATEGORY_LIST.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-3 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => saveEditExpense(item.id)}
                          className="h-9 px-3 bg-white text-black text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Salvar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingExpenseId(null)}
                          className="h-9 px-2.5 text-neutral-400 hover:text-white text-xs cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-neutral-900/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleExpenseStatus(item.id)}
                      className={`p-1 rounded-full transition-colors cursor-pointer shrink-0 ${
                        isPaid
                          ? 'text-emerald-400 hover:text-emerald-300'
                          : 'text-neutral-500 hover:text-white'
                      }`}
                      aria-label={isPaid ? 'Marcar como planejado' : 'Marcar como pago'}
                      title={isPaid ? 'Pago (clique para voltar a planejado)' : 'Marcar como pago'}
                    >
                      {isPaid ? (
                        <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Circle className="w-5 h-5" aria-hidden="true" />
                      )}
                    </button>

                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${meta.color}22`,
                        color: meta.color,
                        border: `1px solid ${meta.color}44`,
                      }}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>

                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">
                        {item.name}
                      </div>
                      <div className="text-xs text-neutral-400 flex items-center gap-1.5 flex-wrap">
                        <span>{meta.shortLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isPaid ? 'text-emerald-400' : 'text-neutral-400'}>
                          {isPaid ? 'Já pago' : 'Planejado'}
                        </span>
                        {item.notes && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[220px]">{item.notes}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-8 sm:pl-0">
                    <span className="text-sm font-mono tabular-nums font-semibold text-red-400">
                      -{formatBRL(item.amount)}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEditExpense(item)}
                        className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-md transition-colors cursor-pointer"
                        aria-label={`Editar ${item.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(item.id)}
                        className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-red-950/60 rounded-md transition-colors cursor-pointer"
                        aria-label={`Remover ${item.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
