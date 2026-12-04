import { CategoryId, CategoryMeta, DebtItem, MonthLedger } from '../types/finance';

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  cartao: {
    id: 'cartao',
    label: 'Cartão de Crédito',
    shortLabel: 'Cartão',
    color: '#7C3AED',
    description: 'Faturas, parcelamentos e compras no crédito',
  },
  casa: {
    id: 'casa',
    label: 'Casa e Moradia',
    shortLabel: 'Casa',
    color: '#2563EB',
    description: 'Aluguel, condomínio, energia, água e internet',
  },
  lazer: {
    id: 'lazer',
    label: 'Lazer e Assinaturas',
    shortLabel: 'Lazer',
    color: '#EA580C',
    description: 'Restaurantes, streaming, passeios e viagens',
  },
  alimentacao: {
    id: 'alimentacao',
    label: 'Alimentação',
    shortLabel: 'Alimentação',
    color: '#059669',
    description: 'Supermercado, feira, padaria e delivery',
  },
  transporte: {
    id: 'transporte',
    label: 'Transporte',
    shortLabel: 'Transporte',
    color: '#0891B2',
    description: 'Combustível, aplicativo, parcela ou manutenção',
  },
  saude: {
    id: 'saude',
    label: 'Saúde',
    shortLabel: 'Saúde',
    color: '#E11D48',
    description: 'Plano de saúde, farmácia e consultas',
  },
  educacao: {
    id: 'educacao',
    label: 'Educação',
    shortLabel: 'Educação',
    color: '#4F46E5',
    description: 'Cursos, faculdade, livros e idiomas',
  },
  outros: {
    id: 'outros',
    label: 'Outros',
    shortLabel: 'Outros',
    color: '#D97706',
    description: 'Despesas eventuais e compromissos diversos',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORIES);

export function createSampleDebts(): DebtItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'sample-1',
      name: 'Fatura Cartão Principal',
      amount: 1420.5,
      category: 'cartao',
      status: 'pendente',
      dueDay: 10,
      notes: 'Compras agrupadas na fatura do cartão',
      purchases: [
        {
          id: 'pur-1',
          name: 'Notebook Trabalho',
          installmentAmount: 320.0,
          totalInstallments: 10,
          currentInstallment: 4,
          createdAt: now,
        },
        {
          id: 'pur-2',
          name: 'Compras do Mês (Supermercado)',
          installmentAmount: 680.0,
          totalInstallments: 1,
          currentInstallment: 1,
          createdAt: now,
        },
        {
          id: 'pur-3',
          name: 'Fone e Acessórios',
          installmentAmount: 240.5,
          totalInstallments: 3,
          currentInstallment: 2,
          createdAt: now,
        },
        {
          id: 'pur-4',
          name: 'Tênis Corrida',
          installmentAmount: 180.0,
          totalInstallments: 6,
          currentInstallment: 5,
          createdAt: now,
        },
      ],
      createdAt: now,
    },
    {
      id: 'sample-2',
      name: 'Aluguel e Condomínio',
      amount: 1350.0,
      category: 'casa',
      status: 'pago',
      dueDay: 5,
      isRecurring: true,
      createdAt: now,
    },
    {
      id: 'sample-3',
      name: 'Energia Elétrica e Internet',
      amount: 289.9,
      category: 'casa',
      status: 'pendente',
      dueDay: 15,
      isRecurring: true,
      createdAt: now,
    },
    {
      id: 'sample-4',
      name: 'Supermercado do Mês',
      amount: 640.0,
      category: 'alimentacao',
      status: 'pago',
      dueDay: 8,
      createdAt: now,
    },
    {
      id: 'sample-5',
      name: 'Jantar, Cinema e Streaming',
      amount: 465.0,
      category: 'lazer',
      status: 'pago',
      dueDay: 18,
      createdAt: now,
    },
    {
      id: 'sample-6',
      name: 'Cartão Loja / Parcela Celular',
      amount: 380.0,
      category: 'cartao',
      status: 'pendente',
      dueDay: 20,
      createdAt: now,
    },
  ];
}

export function createInitialMonthLedger(monthKey: string, withSample = true): MonthLedger {
  return {
    monthKey,
    baseSalary: withSample ? 5200 : 0,
    debts: withSample ? createSampleDebts() : [],
  };
}
