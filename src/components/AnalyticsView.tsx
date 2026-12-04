import { CategoryBreakdown, DebtItem } from '../types/finance';
import { CATEGORIES } from '../data/categories';
import { formatBRL, formatPercent } from '../utils/formatters';
import { CategoryIcon } from './CategoryIcon';
import { SpendingDonutChart } from './SpendingDonutChart';

interface AnalyticsViewProps {
  baseSalary: number;
  totalDebts: number;
  debts: DebtItem[];
  breakdown: CategoryBreakdown[];
}

export function AnalyticsView({
  baseSalary,
  totalDebts,
  debts,
  breakdown,
}: AnalyticsViewProps) {
  const top3Categories = breakdown.slice(0, 3);
  const topDebts = [...debts].sort((a, b) => b.amount - a.amount).slice(0, 5);
  const paidTotal = debts
    .filter((d) => d.status === 'pago')
    .reduce((acc, d) => acc + d.amount, 0);
  const pendingTotal = debts
    .filter((d) => d.status === 'pendente')
    .reduce((acc, d) => acc + d.amount, 0);

  return (
    <div className="space-y-6">
      {/* Top 3 Spending Focus Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {top3Categories.length > 0 ? (
          top3Categories.map((item, idx) => (
            <div
              key={item.category.id}
              className="bg-neutral-950 border border-neutral-800 rounded-xl p-5"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                <span>
                  {idx + 1}º maior gasto <span aria-hidden="true">·</span>{' '}
                  {item.count} {item.count === 1 ? 'conta' : 'contas'}
                </span>
                <span
                  className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 text-white"
                  style={{ backgroundColor: item.category.color }}
                >
                  <CategoryIcon category={item.category.id} className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="mt-2 text-base font-semibold text-white">
                {item.category.label}
              </div>
              <div className="mt-1 text-2xl font-mono tabular-nums font-semibold text-red-400">
                -{formatBRL(item.total)}
              </div>
              <div className="mt-2 text-xs text-neutral-400 font-mono tabular-nums">
                {formatPercent(item.percentOfDebts)} das dívidas
                {baseSalary > 0 && (
                  <>
                    {' '}
                    <span className="text-neutral-600" aria-hidden="true">·</span>{' '}
                    {formatPercent(item.percentOfSalary)} do salário
                  </>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="md:col-span-3 bg-neutral-950 border border-neutral-800 rounded-xl p-8 text-center">
            <p className="text-sm font-medium text-neutral-200">
              Sem dados suficientes para análise
            </p>
            <p className="text-xs text-neutral-400 mt-1">
              Cadastre dívidas na Visão Geral para descobrir onde seu dinheiro está sendo mais concentrado.
            </p>
          </div>
        )}
      </div>

      {/* Main Chart + Top Individual Debts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7">
          <SpendingDonutChart
            breakdown={breakdown}
            totalDebts={totalDebts}
            baseSalary={baseSalary}
            selectedCategory="all"
            onSelectCategory={() => {}}
          />
        </div>

        <div className="xl:col-span-5 bg-neutral-950 border border-neutral-800 rounded-xl p-6 space-y-6">
          <div>
            <h3 className="text-base font-semibold text-white">
              Maiores Dívidas Individuais
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              As 5 contas que mais pesam no seu salário este mês
            </p>

            {topDebts.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6">
                Nenhuma conta cadastrada neste mês.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-neutral-800">
                {topDebts.map((debt, idx) => {
                  const cat = CATEGORIES[debt.category];
                  const pct = totalDebts > 0 ? (debt.amount / totalDebts) * 100 : 0;
                  return (
                    <div key={debt.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white truncate">
                          {idx + 1}. {debt.name}
                        </div>
                        <div className="text-xs text-neutral-400 mt-0.5">
                          {cat.label} <span aria-hidden="true">·</span>{' '}
                          {debt.status === 'pago' ? 'Pago' : 'Pendente'}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-mono tabular-nums font-semibold text-red-400">
                          -{formatBRL(debt.amount)}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-neutral-400">
                          {formatPercent(pct)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-neutral-800 grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-neutral-400">Já Pago no Mês</div>
              <div className="text-lg font-mono tabular-nums font-semibold text-emerald-400 mt-0.5">
                {formatBRL(paidTotal)}
              </div>
            </div>
            <div>
              <div className="text-xs text-neutral-400">Ainda Pendente</div>
              <div className="text-lg font-mono tabular-nums font-semibold text-red-400 mt-0.5">
                -{formatBRL(pendingTotal)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full Category Comparison Table */}
      {breakdown.length > 0 && (
        <div className="bg-neutral-950 border border-neutral-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-800">
            <h3 className="text-base font-semibold text-white">
              Detalhamento Completo por Categoria
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-800 bg-neutral-900/70 text-xs font-medium text-neutral-400">
                  <th className="py-2.5 pl-6 pr-3">Categoria</th>
                  <th className="py-2.5 px-3 text-right">Qtd.</th>
                  <th className="py-2.5 px-3 text-right">Valor Médio</th>
                  <th className="py-2.5 px-3 text-right">% das Dívidas</th>
                  <th className="py-2.5 px-3 text-right">% do Salário</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">Total Gasto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/80 text-sm">
                {breakdown.map((item) => (
                  <tr key={item.category.id} className="hover:bg-neutral-900/60">
                    <td className="py-3 pl-6 pr-3">
                      <div className="font-medium text-white">
                        {item.category.label}
                      </div>
                      <div className="text-xs text-neutral-400">
                        {item.category.description}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-300">
                      {item.count}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-300">
                      -{formatBRL(item.total / item.count)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-300">
                      {formatPercent(item.percentOfDebts)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-300">
                      {baseSalary > 0 ? formatPercent(item.percentOfSalary) : '—'}
                    </td>
                    <td className="py-3 pl-3 pr-6 text-right font-mono tabular-nums font-semibold text-red-400">
                      -{formatBRL(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
