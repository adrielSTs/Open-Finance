export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatPercent(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals).replace('.', ',')}%`;
}

/**
 * Parses flexible numeric input in Brazilian or international formats:
 * "5.000,50" -> 5000.5
 * "5000,50" -> 5000.5
 * "5000.50" -> 5000.5
 * "R$ 1.250,00" -> 1250
 */
export function parseCurrencyInput(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return 0;

  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  let normalized = cleaned;
  if (hasComma && hasDot) {
    // Assume Brazilian format: dots are thousands, comma is decimal
    const lastComma = cleaned.lastIndexOf(',');
    const lastDot = cleaned.lastIndexOf('.');
    if (lastComma > lastDot) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    normalized = cleaned.replace(',', '.');
  } else if (hasDot) {
    // If dot appears with exactly 3 digits after and multiple dots, or looks like thousands separator
    const parts = cleaned.split('.');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3 && parts[0].length >= 1)) {
      normalized = cleaned.replace(/\./g, '');
    }
  }

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100) / 100;
}

export function formatInputCurrency(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '';
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const date = new Date(Number(yearStr), Number(monthStr) - 1 + delta, 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const date = new Date(Number(yearStr), Number(monthStr) - 1, 1);
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function exportLedgerCSV(
  monthKey: string,
  baseSalary: number,
  debts: Array<{ name: string; categoryLabel: string; amount: number; status: string; dueDay?: number; notes?: string }>
): void {
  const header = ['Mês', 'Salário Base', 'Dívida', 'Categoria', 'Valor (R$)', 'Status', 'Vencimento (Dia)', 'Observação'];
  const rows = debts.map((d) => [
    monthKey,
    baseSalary.toFixed(2).replace('.', ','),
    `"${d.name.replace(/"/g, '""')}"`,
    `"${d.categoryLabel}"`,
    d.amount.toFixed(2).replace('.', ','),
    d.status === 'pago' ? 'Pago' : 'Pendente',
    d.dueDay ? String(d.dueDay) : '',
    d.notes ? `"${d.notes.replace(/"/g, '""')}"` : '',
  ]);

  const total = debts.reduce((acc, item) => acc + item.amount, 0);
  const remaining = baseSalary - total;
  rows.push([]);
  rows.push(['Resumo', '', 'Total de Dívidas', '', total.toFixed(2).replace('.', ','), '', '', '']);
  rows.push(['Resumo', '', 'Saldo Restante', '', remaining.toFixed(2).replace('.', ','), '', '', '']);

  const csvContent = '\uFEFF' + [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `saldoclaro-${monthKey}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
