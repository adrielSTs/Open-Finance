export type CategoryId =
  | 'cartao'
  | 'casa'
  | 'lazer'
  | 'alimentacao'
  | 'transporte'
  | 'saude'
  | 'educacao'
  | 'outros';

export type DebtStatus = 'pendente' | 'pago';

export type AppView =
  | 'overview'
  | 'ledger'
  | 'analytics'
  | 'installments'
  | 'simulator'
  | 'vacation';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  color: string;
  description: string;
}

export interface CardPurchase {
  id: string;
  name: string;
  installmentAmount: number;
  totalInstallments: number;
  currentInstallment: number;
  createdAt: string;
}

export interface DebtItem {
  id: string;
  name: string;
  amount: number;
  category: CategoryId;
  status: DebtStatus;
  dueDay?: number;
  notes?: string;
  isRecurring?: boolean;
  purchases?: CardPurchase[];
  createdAt: string;
}

export interface MonthLedger {
  monthKey: string; // Format: YYYY-MM
  baseSalary: number;
  debts: DebtItem[];
}

export interface CategoryBreakdown {
  category: CategoryMeta;
  total: number;
  count: number;
  percentOfDebts: number;
  percentOfSalary: number;
}

export type VacationCategoryId =
  | 'passagem'
  | 'hospedagem'
  | 'alimentacao'
  | 'passeios'
  | 'transporte'
  | 'compras'
  | 'outros';

export type VacationExpenseStatus = 'planejado' | 'pago';

export interface VacationExpenseItem {
  id: string;
  name: string;
  amount: number;
  category: VacationCategoryId;
  status: VacationExpenseStatus;
  notes?: string;
  createdAt: string;
}

export interface VacationPlan {
  destination: string;
  totalBudget: number;
  expenses: VacationExpenseItem[];
}

