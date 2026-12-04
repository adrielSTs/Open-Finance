import { useState } from 'react';
import { CategoryBreakdown, CategoryId } from '../types/finance';
import { formatBRL, formatPercent } from '../utils/formatters';
import { CategoryIcon } from './CategoryIcon';

interface SpendingDonutChartProps {
  breakdown: CategoryBreakdown[];
  totalDebts: number;
  baseSalary: number;
  selectedCategory: CategoryId | 'all';
  onSelectCategory: (category: CategoryId | 'all') => void;
}

export function SpendingDonutChart({
  breakdown,
  totalDebts,
  baseSalary,
  selectedCategory,
  onSelectCategory,
}: SpendingDonutChartProps) {
  const [hoveredId, setHoveredId] = useState<CategoryId | null>(null);

  const activeId = hoveredId ?? (selectedCategory !== 'all' ? selectedCategory : null);
  const activeItem = activeId ? breakdown.find((b) => b.category.id === activeId) : null;
  const topCategory = breakdown[0] ?? null;

  const size = 200;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = breakdown.map((item) => {
    const fraction = totalDebts > 0 ? item.total / totalDebts : 0;
    const dashLength = fraction * circumference;
    const offset = cumulativeOffset;
    cumulativeOffset += dashLength;
    return {
      item,
      dashLength,
      offset,
    };
  });

  return (
    <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-6 h-full">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-semibold text-white">
            Onde Você Está Gastando Mais
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Ranking das categorias de maior peso no orçamento mensal
          </p>
        </div>
        {selectedCategory !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className="text-xs font-medium text-white hover:text-neutral-300 underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Limpar filtro
          </button>
        )}
      </div>

      {breakdown.length === 0 ? (
        <div className="py-12 text-center border-t border-neutral-800">
          <p className="text-sm font-medium text-neutral-200">
            Nenhuma dívida registrada neste mês
          </p>
          <p className="text-xs text-neutral-400 mt-1">
            Adicione suas contas para visualizar o ranking de onde está gastando mais.
          </p>
        </div>
      ) : (
        <div className="flex flex-col xl:flex-row gap-6 items-center xl:items-start">
          {/* Interactive SVG Donut */}
          <div className="shrink-0 flex flex-col items-center justify-center">
            <div className="relative w-[200px] h-[200px]">
              <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                className="-rotate-90"
                role="img"
                aria-label="Gráfico de rosca de distribuição de dívidas por categoria"
              >
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="#171717"
                  strokeWidth={strokeWidth}
                />
                {segments.map(({ item, dashLength, offset }) => {
                  const isDimmed = activeId !== null && activeId !== item.category.id;
                  return (
                    <circle
                      key={item.category.id}
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={item.category.color}
                      strokeWidth={activeId === item.category.id ? strokeWidth + 3 : strokeWidth}
                      strokeDasharray={`${Math.max(dashLength - 1.5, 0)} ${circumference}`}
                      strokeDashoffset={-offset}
                      opacity={isDimmed ? 0.3 : 1}
                      className="transition-all duration-150 cursor-pointer"
                      onMouseEnter={() => setHoveredId(item.category.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() =>
                        onSelectCategory(
                          selectedCategory === item.category.id ? 'all' : item.category.id
                        )
                      }
                    />
                  );
                })}
              </svg>

              {/* Center metric readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pointer-events-none">
                <span className="text-[11px] font-medium text-neutral-400 truncate max-w-full">
                  {activeItem ? activeItem.category.shortLabel : 'Total Dívidas'}
                </span>
                <span className="text-base font-mono tabular-nums font-semibold text-red-400 mt-0.5">
                  -{formatBRL(activeItem ? activeItem.total : totalDebts)}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-neutral-400 mt-0.5">
                  {activeItem
                    ? `${formatPercent(activeItem.percentOfDebts)} das dívidas`
                    : `${breakdown.length} ${breakdown.length === 1 ? 'categoria' : 'categorias'}`}
                </span>
              </div>
            </div>

            {topCategory && (
              <p className="text-xs text-neutral-400 text-center mt-3 max-w-[230px]">
                Maior foco:{' '}
                <span className="font-semibold text-white">{topCategory.category.label}</span>{' '}
                concentra{' '}
                <span className="font-mono tabular-nums font-medium text-white">
                  {formatPercent(topCategory.percentOfDebts)}
                </span>{' '}
                dos gastos.
              </p>
            )}
          </div>

          {/* Ranked Category List */}
          <div className="w-full flex-1 min-w-0 divide-y divide-neutral-800">
            {breakdown.map((item, index) => {
              const isSelected = selectedCategory === item.category.id;
              return (
                <button
                  key={item.category.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(item.category.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() =>
                    onSelectCategory(isSelected ? 'all' : item.category.id)
                  }
                  className={`w-full text-left py-3 px-2.5 rounded-lg transition-colors cursor-pointer ${
                    isSelected ? 'bg-neutral-900' : 'hover:bg-neutral-900/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-mono tabular-nums text-neutral-500 w-4 shrink-0">
                        {index + 1}.
                      </span>
                      <span
                        className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 text-white"
                        style={{ backgroundColor: item.category.color }}
                      >
                        <CategoryIcon category={item.category.id} className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white truncate">
                          {item.category.label}
                        </div>
                        <div className="text-xs text-neutral-400">
                          {item.count} {item.count === 1 ? 'lançamento' : 'lançamentos'}
                          {baseSalary > 0 && (
                            <>
                              {' '}
                              <span aria-hidden="true">·</span>{' '}
                              <span className="font-mono tabular-nums">
                                {formatPercent(item.percentOfSalary)} do salário
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-mono tabular-nums font-semibold text-red-400">
                        -{formatBRL(item.total)}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-neutral-400">
                        {formatPercent(item.percentOfDebts)}
                      </div>
                    </div>
                  </div>

                  {/* Proportional category bar */}
                  <div className="mt-2 h-1.5 w-full bg-neutral-900 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${Math.min(item.percentOfDebts, 100)}%`,
                        backgroundColor: item.category.color,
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
  );
}
