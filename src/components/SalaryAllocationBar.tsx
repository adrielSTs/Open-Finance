import { CategoryBreakdown } from '../types/finance';
import { formatBRL, formatPercent } from '../utils/formatters';

interface SalaryAllocationBarProps {
  baseSalary: number;
  totalDebts: number;
  breakdown: CategoryBreakdown[];
}

export function SalaryAllocationBar({
  baseSalary,
  totalDebts,
  breakdown,
}: SalaryAllocationBarProps) {
  const remaining = baseSalary - totalDebts;
  const isNegative = remaining < 0;

  const freePct =
    baseSalary > 0 ? Math.max(0, Math.min(100, (remaining / baseSalary) * 100)) : 0;
  const debtPct =
    baseSalary > 0
      ? Math.max(0, Math.min(100, (totalDebts / baseSalary) * 100))
      : totalDebts > 0
      ? 100
      : 0;

  const size = 232;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const totalReference = baseSalary > 0 ? Math.max(baseSalary, totalDebts) : Math.max(totalDebts, 1);
  const greenLength = remaining > 0 ? (remaining / totalReference) * circumference : 0;
  const redLength = totalDebts > 0 ? (totalDebts / totalReference) * circumference : 0;

  return (
    <section
      aria-label="Balanço do Salário"
      className="bg-neutral-950 border border-neutral-800 rounded-xl p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
        <div>
          <h2 className="text-base font-semibold text-white">
            Balanço do Salário
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Saldo positivo em verde e total de dívidas em vermelho com saldo restante no centro
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-neutral-400">
          Salário Base:{' '}
          <span className="font-semibold text-white">{formatBRL(baseSalary)}</span>
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-14 py-1">
        {/* Round Globe Chart with Saldo Restante in the Center */}
        <div className="relative w-[232px] h-[232px] shrink-0">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            role="img"
            aria-label="Gráfico redondo comparando saldo positivo e dívidas com saldo restante no centro"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#171717"
              strokeWidth={strokeWidth}
            />

            {greenLength > 0 && (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#22c55e"
                strokeWidth={strokeWidth}
                strokeDasharray={`${greenLength} ${circumference}`}
                strokeDashoffset={0}
                className="transition-all duration-300"
              />
            )}

            {redLength > 0 && (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#ef4444"
                strokeWidth={strokeWidth}
                strokeDasharray={`${redLength} ${circumference}`}
                strokeDashoffset={-greenLength}
                className="transition-all duration-300"
              />
            )}
          </svg>

          {/* Center of the Globe */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
            <span className="text-[11px] font-medium text-neutral-400">
              {isNegative ? 'Saldo Negativo' : 'Saldo Restante'}
            </span>
            <span
              className={`text-xl font-mono tabular-nums font-bold mt-1 ${
                isNegative
                  ? 'text-red-400'
                  : remaining > 0
                  ? 'text-emerald-400'
                  : 'text-white'
              }`}
            >
              {formatBRL(remaining)}
            </span>
            <span className="text-[11px] font-mono tabular-nums text-neutral-400 mt-1">
              {baseSalary > 0
                ? isNegative
                  ? `Excede em ${formatPercent(debtPct - 100)}`
                  : `${formatPercent(freePct)} livre`
                : 'Defina o salário'}
            </span>
          </div>
        </div>

        {/* Right Side Numerical Summary */}
        <div className="w-full max-w-sm space-y-4">
          <div className="pb-3 border-b border-neutral-800">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                <span>Saldo Positivo</span>
              </span>
              <span className="font-mono tabular-nums">{formatPercent(freePct)}</span>
            </div>
            <div className="text-xl font-mono tabular-nums font-semibold text-emerald-400 mt-1">
              {remaining > 0 ? formatBRL(remaining) : formatBRL(0)}
            </div>
          </div>

          <div className="pb-3 border-b border-neutral-800">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" aria-hidden="true" />
                <span>Dívidas (Negativo)</span>
              </span>
              <span className="font-mono tabular-nums">{formatPercent(debtPct)}</span>
            </div>
            <div className="text-xl font-mono tabular-nums font-semibold text-red-400 mt-1">
              -{formatBRL(totalDebts)}
            </div>
          </div>

          {breakdown.length > 0 && (
            <div className="text-xs text-neutral-400">
              Maior peso:{' '}
              <span className="font-semibold text-white">
                {breakdown[0].category.label}
              </span>{' '}
              <span className="font-mono tabular-nums text-red-400 font-medium">
                (-{formatBRL(breakdown[0].total)})
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
