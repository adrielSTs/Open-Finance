import { useState, useMemo } from 'react';
import {
  Search,
  CheckCircle2,
  Clock,
  Pencil,
  Trash2,
  ArrowUpDown,
  Plus,
  ChevronRight,
  Copy,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_LIST } from '../data/categories';
import { CategoryId, DebtItem, DebtStatus } from '../types/finance';
import { formatBRL, formatPercent } from '../utils/formatters';
import { CategoryIcon } from './CategoryIcon';

type SortField = 'amount' | 'name' | 'category' | 'dueDay';

interface DebtTableProps {
  debts: DebtItem[];
  baseSalary: number;
  selectedCategory: CategoryId | 'all';
  onSelectCategory: (cat: CategoryId | 'all') => void;
  onToggleStatus: (id: string) => void;
  onEdit: (debt: DebtItem) => void;
  onDelete: (id: string) => void;
  onOpenNewModal: () => void;
  onOpenCardDrawer: (debt: DebtItem) => void;
  canImportFromPrevious?: boolean;
  previousMonthLabel?: string;
  onImportFromPrevious?: () => void;
  compact?: boolean;
}

export function DebtTable({
  debts,
  baseSalary,
  selectedCategory,
  onSelectCategory,
  onToggleStatus,
  onEdit,
  onDelete,
  onOpenNewModal,
  onOpenCardDrawer,
  canImportFromPrevious = false,
  previousMonthLabel,
  onImportFromPrevious,
  compact = false,
}: DebtTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DebtStatus>('all');
  const [sortField, setSortField] = useState<SortField>('amount');
  const [sortAsc, setSortAsc] = useState(false);

  const filteredDebts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return debts
      .filter((d) => {
        if (selectedCategory !== 'all' && d.category !== selectedCategory) return false;
        if (statusFilter !== 'all' && d.status !== statusFilter) return false;
        if (query) {
          const catLabel = CATEGORIES[d.category]?.label.toLowerCase() ?? '';
          const matchName = d.name.toLowerCase().includes(query);
          const matchNotes = d.notes?.toLowerCase().includes(query) ?? false;
          const matchCat = catLabel.includes(query);
          if (!matchName && !matchNotes && !matchCat) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'amount') {
          cmp = a.amount - b.amount;
        } else if (sortField === 'name') {
          cmp = a.name.localeCompare(b.name, 'pt-BR');
        } else if (sortField === 'category') {
          cmp = CATEGORIES[a.category].label.localeCompare(CATEGORIES[b.category].label, 'pt-BR');
        } else if (sortField === 'dueDay') {
          cmp = (a.dueDay ?? 99) - (b.dueDay ?? 99);
        }
        return sortAsc ? cmp : -cmp;
      });
  }, [debts, selectedCategory, statusFilter, searchQuery, sortField, sortAsc]);

  const filteredTotal = useMemo(
    () => filteredDebts.reduce((acc, item) => acc + item.amount, 0),
    [filteredDebts]
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'name' || field === 'category' || field === 'dueDay');
    }
  };

  return (
    <div className="bg-neutral-950 border border-neutral-800 rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="p-5 border-b border-neutral-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              Lista de Dívidas e Contas
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              {filteredDebts.length}{' '}
              {filteredDebts.length === 1 ? 'item exibido' : 'itens exibidos'}{' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="font-mono tabular-nums font-medium text-red-400">
                Subtotal: -{formatBRL(filteredTotal)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-neutral-900 border border-neutral-800 rounded-lg">
              {(['all', 'pendente', 'pago'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === status
                      ? 'bg-white text-black'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {status === 'all' ? 'Todas' : status === 'pendente' ? 'Pendentes' : 'Pagas'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search + Category Select */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar dívida por nome ou observação..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
            />
          </div>

          <select
            aria-label="Filtrar por categoria"
            value={selectedCategory}
            onChange={(e) => onSelectCategory(e.target.value as CategoryId | 'all')}
            className="h-9 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white sm:w-52"
          >
            <option value="all">Todas as categorias</option>
            {CATEGORY_LIST.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Empty State */}
      {filteredDebts.length === 0 ? (
        <div className="py-12 px-6 text-center">
          <p className="text-sm font-medium text-neutral-200">
            {debts.length === 0
              ? 'Nenhuma dívida cadastrada neste mês'
              : 'Nenhuma dívida encontrada para os filtros aplicados'}
          </p>
          <p className="text-xs text-neutral-400 mt-1 max-w-sm mx-auto">
            {debts.length === 0
              ? 'Adicione suas contas de cartão de crédito, casa ou lazer para calcular automaticamente quanto sobra do seu salário.'
              : 'Tente limpar a busca ou selecionar todas as categorias.'}
          </p>
          {debts.length === 0 ? (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onOpenNewModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Registrar Primeira Dívida</span>
              </button>
              {canImportFromPrevious && onImportFromPrevious && (
                <button
                  type="button"
                  onClick={onImportFromPrevious}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-700 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Avançar Parcelas e Fixas{previousMonthLabel ? ` de ${previousMonthLabel}` : ''}
                  </span>
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                onSelectCategory('all');
              }}
              className="mt-4 inline-flex items-center px-3 py-1.5 text-xs font-medium text-white hover:text-neutral-300 underline underline-offset-2 cursor-pointer"
            >
              Restaurar filtros
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Stacked Cards (< 640px) */}
          <div className="sm:hidden divide-y divide-neutral-800/80">
            {filteredDebts.map((debt) => {
              const cat = CATEGORIES[debt.category] ?? CATEGORIES.outros;
              const pctSalary = baseSalary > 0 ? (debt.amount / baseSalary) * 100 : 0;
              const isCard = debt.category === 'cartao' || Boolean(debt.purchases && debt.purchases.length > 0);
              const purchaseCount = debt.purchases?.length ?? 0;

              return (
                <div
                  key={debt.id}
                  onClick={() => {
                    if (isCard) onOpenCardDrawer(debt);
                  }}
                  className={`p-4 space-y-2.5 ${isCard ? 'cursor-pointer active:bg-neutral-900' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className="w-7 h-7 rounded-md flex items-center justify-center text-white shrink-0 mt-0.5"
                        style={{ backgroundColor: cat.color }}
                      >
                        <CategoryIcon category={debt.category} className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 font-medium text-sm text-white">
                          <span className="truncate">{debt.name}</span>
                          {isCard && <ChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" aria-hidden="true" />}
                        </div>
                        <div className="text-xs text-neutral-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span>{cat.shortLabel}</span>
                          {isCard && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-neutral-300">
                                {purchaseCount > 0 ? `${purchaseCount} compras` : 'Abrir gaveta'}
                              </span>
                            </>
                          )}
                          {!isCard && debt.isRecurring && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-neutral-300">Fixa</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-mono tabular-nums font-semibold text-red-400">
                        -{formatBRL(debt.amount)}
                      </div>
                      {baseSalary > 0 && (
                        <div className="text-[11px] font-mono tabular-nums text-neutral-500">
                          {formatPercent(pctSalary)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleStatus(debt.id);
                      }}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                        debt.status === 'pago' ? 'text-emerald-400' : 'text-neutral-400'
                      }`}
                    >
                      {debt.status === 'pago' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{debt.status === 'pago' ? 'Pago' : 'Pendente'}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit(debt);
                        }}
                        className="p-1.5 text-neutral-400 hover:text-white rounded-md cursor-pointer"
                        aria-label={`Editar ${debt.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(debt.id);
                        }}
                        className="p-1.5 text-neutral-400 hover:text-red-400 rounded-md cursor-pointer"
                        aria-label={`Excluir ${debt.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop / Tablet Table (>= 640px) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-800 bg-neutral-900/70 text-xs font-medium text-neutral-400">
                <th className="py-2.5 pl-5 pr-3">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer whitespace-nowrap"
                  >
                    <span>Dívida</span>
                    <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-2.5 px-3 hidden sm:table-cell">
                  <button
                    type="button"
                    onClick={() => handleSort('category')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer whitespace-nowrap"
                  >
                    <span>Categoria</span>
                    <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                {!compact && (
                  <th className="py-2.5 px-3 hidden md:table-cell">
                    <button
                      type="button"
                      onClick={() => handleSort('dueDay')}
                      className="inline-flex items-center gap-1 hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      <span>Vencimento</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                )}
                <th className="py-2.5 px-3">Situação</th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('amount')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer whitespace-nowrap ml-auto"
                  >
                    <span>Valor</span>
                    <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-2.5 pl-3 pr-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/80 text-sm">
              {filteredDebts.map((debt) => {
                const cat = CATEGORIES[debt.category] ?? CATEGORIES.outros;
                const pctSalary = baseSalary > 0 ? (debt.amount / baseSalary) * 100 : 0;
                const isCard = debt.category === 'cartao' || Boolean(debt.purchases && debt.purchases.length > 0);
                const purchaseCount = debt.purchases?.length ?? 0;

                return (
                  <tr
                    key={debt.id}
                    onClick={() => {
                      if (isCard) onOpenCardDrawer(debt);
                    }}
                    className={`transition-colors ${
                      isCard
                        ? 'hover:bg-neutral-900 cursor-pointer'
                        : 'hover:bg-neutral-900/60'
                    }`}
                  >
                    <td className="py-3 pl-5 pr-3">
                      <div className="flex items-center gap-1.5 font-medium text-white">
                        {isCard ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCardDrawer(debt);
                            }}
                            className="inline-flex items-center gap-1 text-left font-medium text-white hover:underline cursor-pointer"
                          >
                            <span>{debt.name}</span>
                            <ChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" aria-hidden="true" />
                          </button>
                        ) : (
                          <span>{debt.name}</span>
                        )}
                      </div>
                      <div className="text-xs text-neutral-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="sm:hidden">{cat.label}</span>
                        {isCard && (
                          <>
                            <span className="sm:hidden" aria-hidden="true">·</span>
                            <span className="text-neutral-300 font-medium">
                              {purchaseCount > 0
                                ? `${purchaseCount} ${purchaseCount === 1 ? 'compra' : 'compras'} na gaveta`
                                : 'Abrir gaveta de compras'}
                            </span>
                          </>
                        )}
                        {!isCard && debt.isRecurring && (
                          <>
                            <span className="sm:hidden" aria-hidden="true">·</span>
                            <span className="text-neutral-300">Fixa mensal</span>
                          </>
                        )}
                        {!isCard && debt.notes && (
                          <>
                            {(debt.isRecurring || false) && <span aria-hidden="true">·</span>}
                            {!debt.isRecurring && <span className="sm:hidden" aria-hidden="true">·</span>}
                            <span className="truncate max-w-[220px]">{debt.notes}</span>
                          </>
                        )}
                        {!isCard && !debt.notes && debt.dueDay && (
                          <span className="md:hidden font-mono tabular-nums">
                            Dia {debt.dueDay}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-3 hidden sm:table-cell">
                      <div className="inline-flex items-center gap-2 text-xs text-neutral-300">
                        <span
                          className="w-6 h-6 rounded-md flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: cat.color }}
                        >
                          <CategoryIcon category={debt.category} className="w-3.5 h-3.5" />
                        </span>
                        <span>{cat.label}</span>
                      </div>
                    </td>

                    {!compact && (
                      <td className="py-3 px-3 hidden md:table-cell text-xs font-mono tabular-nums text-neutral-400">
                        {debt.dueDay ? `Dia ${String(debt.dueDay).padStart(2, '0')}` : '—'}
                      </td>
                    )}

                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleStatus(debt.id);
                        }}
                        title={debt.status === 'pago' ? 'Marcar como pendente' : 'Marcar como paga'}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          debt.status === 'pago'
                            ? 'text-emerald-400 hover:text-emerald-300'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {debt.status === 'pago' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{debt.status === 'pago' ? 'Pago' : 'Pendente'}</span>
                      </button>
                    </td>

                    <td className="py-3 px-3 text-right">
                      <div className="font-mono tabular-nums font-semibold text-red-400">
                        -{formatBRL(debt.amount)}
                      </div>
                      {baseSalary > 0 && (
                        <div className="text-[11px] font-mono tabular-nums text-neutral-500">
                          {formatPercent(pctSalary)} do salário
                        </div>
                      )}
                    </td>

                    <td className="py-3 pl-3 pr-5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(debt);
                          }}
                          className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-md transition-colors cursor-pointer"
                          aria-label={`Editar ${debt.name}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(debt.id);
                          }}
                          className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-red-950/60 rounded-md transition-colors cursor-pointer"
                          aria-label={`Excluir ${debt.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}
