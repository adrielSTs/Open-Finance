import { useState, useMemo } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import { CATEGORIES, CATEGORY_LIST } from '../data/categories';
import { CategoryId, DebtItem } from '../types/finance';
import { formatBRL, formatInputCurrency, formatPercent, parseCurrencyInput } from '../utils/formatters';

interface SimulatorViewProps {
  baseSalary: number;
  totalDebts: number;
  onAddRealDebt: (debt: Omit<DebtItem, 'id' | 'createdAt'>) => void;
}

export function SimulatorView({
  baseSalary,
  totalDebts,
  onAddRealDebt,
}: SimulatorViewProps) {
  const [simSalaryText, setSimSalaryText] = useState(formatInputCurrency(baseSalary) || '0');
  const [extraName, setExtraName] = useState('Nova Compra Parcelada');
  const [extraAmountText, setExtraAmountText] = useState('350,00');
  const [extraCategory, setExtraCategory] = useState<CategoryId>('cartao');
  const [savedNotice, setSavedNotice] = useState(false);

  const simSalary = useMemo(() => parseCurrencyInput(simSalaryText), [simSalaryText]);
  const extraAmount = useMemo(() => parseCurrencyInput(extraAmountText), [extraAmountText]);

  const currentRemaining = baseSalary - totalDebts;
  const projectedTotalDebts = totalDebts + extraAmount;
  const projectedRemaining = simSalary - projectedTotalDebts;
  const projectedPct = simSalary > 0 ? (projectedTotalDebts / simSalary) * 100 : 0;

  const handleReset = () => {
    setSimSalaryText(formatInputCurrency(baseSalary) || '0');
    setExtraName('Nova Compra Parcelada');
    setExtraAmountText('350,00');
    setExtraCategory('cartao');
    setSavedNotice(false);
  };

  const handleCommitToLedger = () => {
    if (!extraName.trim() || extraAmount <= 0) return;
    onAddRealDebt({
      name: extraName.trim(),
      amount: extraAmount,
      category: extraCategory,
      status: 'pendente',
      notes: 'Adicionado via Simulador',
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Inputs Panel */}
      <div className="lg:col-span-6 bg-neutral-950 border border-neutral-800 rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              Simulador de Impacto no Salário
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Teste uma nova dívida ou mudança salarial sem alterar seus lançamentos atuais
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Resetar</span>
          </button>
        </div>

        <div>
          <label htmlFor="sim-salary" className="block text-xs font-medium text-neutral-300 mb-1.5">
            Salário Base Simulado (R$)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-neutral-400">
              R$
            </span>
            <input
              id="sim-salary"
              type="text"
              inputMode="decimal"
              value={simSalaryText}
              onChange={(e) => setSimSalaryText(e.target.value)}
              className="w-full h-10 pl-9 pr-3 text-sm font-mono tabular-nums bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 space-y-4">
          <h3 className="text-sm font-semibold text-white">
            Simular Nova Dívida ou Parcela
          </h3>

          <div>
            <label htmlFor="sim-debt-name" className="block text-xs font-medium text-neutral-300 mb-1.5">
              Nome do novo gasto
            </label>
            <input
              id="sim-debt-name"
              type="text"
              value={extraName}
              onChange={(e) => setExtraName(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sim-debt-amount" className="block text-xs font-medium text-neutral-300 mb-1.5">
                Valor mensal (R$)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-neutral-400">
                  R$
                </span>
                <input
                  id="sim-debt-amount"
                  type="text"
                  inputMode="decimal"
                  value={extraAmountText}
                  onChange={(e) => setExtraAmountText(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 text-sm font-mono tabular-nums bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sim-debt-cat" className="block text-xs font-medium text-neutral-300 mb-1.5">
                Categoria
              </label>
              <select
                id="sim-debt-cat"
                value={extraCategory}
                onChange={(e) => setExtraCategory(e.target.value as CategoryId)}
                className="w-full h-10 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
              >
                {CATEGORY_LIST.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCommitToLedger}
            disabled={!extraName.trim() || extraAmount <= 0}
            className="w-full h-10 px-4 bg-white hover:bg-neutral-200 disabled:opacity-40 text-black text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Adicionar Esta Dívida ao Mês Real</span>
          </button>

          {savedNotice && (
            <p className="text-xs font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-900 rounded-lg px-3 py-2">
              Dívida adicionada ao seu orçamento mensal com sucesso.
            </p>
          )}
        </div>
      </div>

      {/* Comparison Results Panel */}
      <div className="lg:col-span-6 bg-neutral-950 border border-neutral-800 rounded-xl p-6 space-y-6">
        <div>
          <h2 className="text-base font-semibold text-white">
            Resultado da Simulação
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Comparativo entre o cenário atual e o cenário projetado
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-neutral-900 border border-neutral-800 rounded-lg">
            <div className="text-xs text-neutral-400">Saldo Restante Atual</div>
            <div
              className={`mt-1 text-xl font-mono tabular-nums font-semibold ${
                currentRemaining >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {formatBRL(currentRemaining)}
            </div>
            <div className="text-xs text-red-400 mt-1 font-mono tabular-nums">
              Dívidas atuais: -{formatBRL(totalDebts)}
            </div>
          </div>

          <div className="p-4 bg-neutral-900 border border-neutral-800 rounded-lg">
            <div className="text-xs text-neutral-400">Saldo Restante Simulado</div>
            <div
              className={`mt-1 text-xl font-mono tabular-nums font-semibold ${
                projectedRemaining >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {formatBRL(projectedRemaining)}
            </div>
            <div className="text-xs text-neutral-400 mt-1 font-mono tabular-nums">
              Com <span className="text-red-400">-{formatBRL(extraAmount)}</span> em{' '}
              {CATEGORIES[extraCategory].shortLabel}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-neutral-400">Salário Base Considerado</span>
            <span className="font-mono tabular-nums font-medium text-white">
              {formatBRL(simSalary)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-neutral-400">Dívidas Totais Projetadas</span>
            <span className="font-mono tabular-nums font-semibold text-red-400">
              -{formatBRL(projectedTotalDebts)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-neutral-400">Comprometimento Salarial</span>
            <span
              className={`font-mono tabular-nums font-semibold ${
                projectedPct > 100
                  ? 'text-red-400'
                  : projectedPct > 80
                  ? 'text-white'
                  : 'text-emerald-400'
              }`}
            >
              {formatPercent(projectedPct)}
            </span>
          </div>
        </div>

        <div
          className={`p-4 rounded-lg border text-xs font-medium ${
            projectedRemaining < 0
              ? 'bg-red-950/60 border-red-900 text-red-300'
              : projectedPct > 80
              ? 'bg-neutral-900 border-neutral-700 text-neutral-200'
              : 'bg-emerald-950/60 border-emerald-900 text-emerald-300'
          }`}
        >
          {projectedRemaining < 0
            ? `Atenção: com esse gasto, suas dívidas ultrapassam o salário em ${formatBRL(
                Math.abs(projectedRemaining)
              )}.`
            : projectedPct > 80
            ? `Cuidado: ${formatPercent(
                projectedPct
              )} do seu salário ficaria comprometido, deixando pouca margem para imprevistos.`
            : `Cenário saudável: ainda sobrariam ${formatBRL(
                projectedRemaining
              )} livres no mês após todas as dívidas.`}
        </div>
      </div>
    </div>
  );
}
