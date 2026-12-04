import { CardPurchase, DebtItem, MonthLedger } from '../types/finance';

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface CarryForwardResult {
  ledger: MonthLedger;
  advancedPurchasesCount: number;
  recurringDebtsCount: number;
}

/**
 * Pure deterministic carry-forward from one month to the next:
 * 1. Advances every credit card purchase where currentInstallment < totalInstallments (+1).
 * 2. Drops single-payment (1/1) or already finished (N/N) purchases.
 * 3. Copies recurring fixed bills (isRecurring === true) with status reset to 'pendente'.
 */
export function buildNextMonthLedger(
  sourceLedger: MonthLedger,
  targetMonthKey: string
): CarryForwardResult {
  const now = new Date().toISOString();
  const nextDebts: DebtItem[] = [];
  let advancedPurchasesCount = 0;
  let recurringDebtsCount = 0;

  for (const debt of sourceLedger.debts) {
    const isCardWithPurchases = Boolean(debt.purchases && debt.purchases.length > 0);

    if (isCardWithPurchases && debt.purchases) {
      const carriedPurchases: CardPurchase[] = [];

      for (const purchase of debt.purchases) {
        if (
          purchase.totalInstallments > 1 &&
          purchase.currentInstallment < purchase.totalInstallments
        ) {
          carriedPurchases.push({
            ...purchase,
            id: generateId('pur'),
            currentInstallment: purchase.currentInstallment + 1,
            createdAt: now,
          });
          advancedPurchasesCount += 1;
        }
      }

      if (carriedPurchases.length > 0 || debt.isRecurring || debt.category === 'cartao') {
        const sum =
          Math.round(
            carriedPurchases.reduce((acc, p) => acc + p.installmentAmount, 0) * 100
          ) / 100;

        nextDebts.push({
          ...debt,
          id: generateId('debt'),
          status: 'pendente',
          amount: sum,
          purchases: carriedPurchases,
          createdAt: now,
        });
      }
      continue;
    }

    if (debt.isRecurring) {
      recurringDebtsCount += 1;
      nextDebts.push({
        ...debt,
        id: generateId('debt'),
        status: 'pendente',
        purchases: debt.category === 'cartao' ? [] : undefined,
        createdAt: now,
      });
    } else if (debt.category === 'cartao') {
      // Keep empty credit card shell ready for next month's purchases
      nextDebts.push({
        ...debt,
        id: generateId('debt'),
        status: 'pendente',
        amount: 0,
        purchases: [],
        createdAt: now,
      });
    }
  }

  return {
    ledger: {
      monthKey: targetMonthKey,
      baseSalary: sourceLedger.baseSalary,
      debts: nextDebts,
    },
    advancedPurchasesCount,
    recurringDebtsCount,
  };
}
