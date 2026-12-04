import { useState, useMemo } from 'react';
import { CreditCard, ChevronRight, Plus } from 'lucide-react';
import { CardPurchase, DebtItem } from '../types/finance';
import { formatBRL, formatMonthLabel, formatPercent, shiftMonthKey } from '../utils/formatters';

interface InstallmentsViewProps {
  debts: DebtItem[];
  monthKey: string;
  onOpenCardDrawer: (debt: DebtItem) => void;
  onUpdatePurchases: (debtId: string, purchases: CardPurchase[]) => void;
  onOpenNewCardModal: () => void;
}

interface FlattenedPurchase {
  debt: DebtItem;
  purchase: CardPurchase;
  remainingInstallments: number;
  remainingBalance: number;
  totalPurchaseValue: number;
  progressPct: number;
  payoffMonthKey: string;
}

export function InstallmentsView({
  debts,
  monthKey,
  onOpenCardDrawer,
  onUpdatePurchases,
  onOpenNewCardModal,
}: InstallmentsViewProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'ongoing' | 'finishing'>('all');
  const [selectedCardId, setSelectedCardId] = useState<string>('all');

  const cardDebts = useMemo(
    () => debts.filter((d) => d.category === 'cartao' || (d.purchases && d.purchases.length > 0)),
    [debts]
  );

  const allInstallments: FlattenedPurchase[] = useMemo(() => {
    const items: FlattenedPurchase[] = [];
    for (const debt of cardDebts) {
      for (const purchase of debt.purchases ?? []) {
        const remainingInstallments = Math.max(
          0,
          purchase.totalInstallments - purchase.currentInstallment
        );
        const remainingBalance = remainingInstallments * purchase.installmentAmount;
        const totalPurchaseValue = purchase.totalInstallments * purchase.installmentAmount;
        const progressPct =
          purchase.totalInstallments > 0
            ? (purchase.currentInstallment / purchase.totalInstallments) * 100
            : 100;
        const payoffMonthKey = shiftMonthKey(monthKey, remainingInstallments);

        items.push({
          debt,
          purchase,
          remainingInstallments,
          remainingBalance,
          totalPurchaseValue,
          progressPct,
          payoffMonthKey,
        });
      }
    }

    return items.sort((a, b) => b.remainingInstallments - a.remainingInstallments);
  }, [cardDebts, monthKey]);

  const filteredItems = useMemo(() => {
    return allInstallments.filter((item) => {
      if (selectedCardId !== 'all' && item.debt.id !== selectedCardId) return false;
      if (filterMode === 'ongoing') return item.remainingInstallments > 0;
      if (filterMode === 'finishing') return item.remainingInstallments === 0;
      return true;
    });
  }, [allInstallments, filterMode, selectedCardId]);

  const summary = useMemo(() => {
    const monthlyTotal = allInstallments.reduce(
      (acc, i) => acc + i.purchase.installmentAmount,
      0
    );
    const futureRemainingTotal = allInstallments.reduce(
      (acc, i) => acc + i.remainingBalance,
      0
    );
    const ongoingCount = allInstallments.filter((i) => i.remainingInstallments > 0).length;

    return {
      monthlyTotal,
      futureRemainingTotal,
      ongoingCount,
    };
  }, [allInstallments]);

  const handleAdjustInstallment = (debt: DebtItem, purchaseId: string, delta: number) => {
    const purchases = debt.purchases ?? [];
    const updated = purchases.map((p) => {
      if (p.id !== purchaseId) return p;
      const next = Math.max(1, Math.min(p.totalInstallments, p.currentInstallment + delta));
      return { ...p, currentInstallment: next };
    });
    onUpdatePurchases(debt.id, updated);
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-5">
          <div className="text-xs font-medium text-neutral-400">
            Parcelas Neste Mês
          </div>
          <div className="mt-2 text-2xl font-mono tabular-nums font-semibold text-red-400">
            -{formatBRL(summary.monthlyTotal)}
          </div>
          <div className="mt-2 text-xs text-neutral-400">
            Soma das compras lançadas nos cartões
          </div>
        </div>

        <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-5">
          <div className="text-xs font-medium text-neutral-400">
            Saldo Futuro Restante
          </div>
          <div className="mt-2 text-2xl font-mono tabular-nums font-semibold text-red-400">
            -{formatBRL(summary.futureRemainingTotal)}
          </div>
          <div className="mt-2 text-xs text-neutral-400">
            Total que ainda falta pagar nos próximos meses
          </div>
        </div>

        <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-5">
          <div className="text-xs font-medium text-neutral-400">
            Compras Parceladas Ativas
          </div>
          <div className="mt-2 text-2xl font-mono tabular-nums font-semibold text-white">
            {summary.ongoingCount}
          </div>
          <div className="mt-2 text-xs text-neutral-400">
            De {allInstallments.length}{' '}
            {allInstallments.length === 1 ? 'compra registrada' : 'compras registradas'}
          </div>
        </div>
      </div>

      {/* Main Installments Container */}
      <div className="bg-neutral-950 border border-neutral-800 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-neutral-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Acompanhamento de Parcelas do Cartão
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Veja exatamente quantas parcelas faltam para quitar cada compra adicionada
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {cardDebts.length > 1 && (
              <select
                aria-label="Filtrar por cartão"
                value={selectedCardId}
                onChange={(e) => setSelectedCardId(e.target.value)}
                className="h-9 px-3 text-xs bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-white"
              >
                <option value="all">Todos os cartões</option>
                {cardDebts.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name}
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center gap-1 p-1 bg-neutral-900 border border-neutral-800 rounded-lg">
              {(['all', 'ongoing', 'finishing'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setFilterMode(mode)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filterMode === mode
                      ? 'bg-white text-black'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {mode === 'all'
                    ? 'Todas'
                    : mode === 'ongoing'
                    ? 'Faltam Parcelas'
                    : 'Última / À Vista'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {allInstallments.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm font-medium text-neutral-200">
              Nenhuma compra parcelada encontrada
            </p>
            <p className="text-xs text-neutral-400 mt-1 max-w-md mx-auto">
              {cardDebts.length > 0
                ? 'Clique no seu cartão na Lista de Dívidas e Contas (ou abaixo) para abrir a gaveta e adicionar compras parceladas.'
                : 'Crie uma dívida na categoria Cartão de Crédito para abrir a gaveta de compras e acompanhar as parcelas.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {cardDebts.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onOpenCardDrawer(card)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Abrir gaveta: {card.name}</span>
                </button>
              ))}
              {cardDebts.length === 0 && (
                <button
                  type="button"
                  onClick={onOpenNewCardModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Adicionar Cartão de Crédito</span>
                </button>
              )}
            </div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-neutral-200">
              Nenhuma compra neste filtro
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterMode('all');
                setSelectedCardId('all');
              }}
              className="mt-3 text-xs font-medium text-white hover:text-neutral-300 underline underline-offset-2 cursor-pointer"
            >
              Mostrar todas as compras
            </button>
          </div>
        ) : (
          <div className="divide-y divide-neutral-800/80">
            {filteredItems.map(
              ({
                debt,
                purchase,
                remainingInstallments,
                remainingBalance,
                totalPurchaseValue,
                progressPct,
                payoffMonthKey,
              }) => {
                const isSingle = purchase.totalInstallments === 1;
                const isLast = !isSingle && remainingInstallments === 0;

                return (
                  <div
                    key={`${debt.id}-${purchase.id}`}
                    className="p-5 hover:bg-neutral-900/60 transition-colors"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-white">
                              {purchase.name}
                            </h3>
                            <div className="text-xs text-neutral-400 mt-0.5">
                              <span>{debt.name}</span>{' '}
                              <span aria-hidden="true">·</span>{' '}
                              <span className="font-mono tabular-nums">
                                Valor total: {formatBRL(totalPurchaseValue)}
                              </span>
                            </div>
                          </div>

                          <div className="text-left lg:text-right">
                            <span
                              className={`text-xs font-semibold ${
                                isLast || isSingle
                                  ? 'text-emerald-400'
                                  : 'text-white'
                              }`}
                            >
                              {isSingle
                                ? 'Compra à vista (quitada neste mês)'
                                : isLast
                                ? 'Última parcela neste mês'
                                : `Faltam ${remainingInstallments} ${
                                    remainingInstallments === 1 ? 'parcela' : 'parcelas'
                                  } · Termina em ${formatMonthLabel(payoffMonthKey)}`}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 bg-neutral-900 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-200 ${
                                remainingInstallments === 0 ? 'bg-emerald-500' : 'bg-white'
                              }`}
                              style={{ width: `${Math.min(progressPct, 100)}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono tabular-nums text-neutral-400 shrink-0">
                            {purchase.currentInstallment}/{purchase.totalInstallments} (
                            {formatPercent(progressPct, 0)})
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-5 pt-2 lg:pt-0 border-t lg:border-t-0 border-neutral-800 shrink-0">
                        <div className="text-left lg:text-right">
                          <div className="text-xs text-neutral-400">Parcela mensal</div>
                          <div className="text-sm font-mono tabular-nums font-semibold text-red-400">
                            -{formatBRL(purchase.installmentAmount)}
                          </div>
                        </div>

                        <div className="text-left lg:text-right">
                          <div className="text-xs text-neutral-400">Falta pagar</div>
                          <div className="text-sm font-mono tabular-nums font-semibold text-red-400">
                            {remainingBalance > 0 ? `-${formatBRL(remainingBalance)}` : formatBRL(0)}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {purchase.totalInstallments > 1 && (
                            <div className="flex items-center gap-1 bg-neutral-900 border border-neutral-800 rounded-lg p-1">
                              <button
                                type="button"
                                onClick={() => handleAdjustInstallment(debt, purchase.id, -1)}
                                disabled={purchase.currentInstallment <= 1}
                                className="w-7 h-7 rounded bg-neutral-950 border border-neutral-700 text-white hover:bg-neutral-800 disabled:opacity-40 text-xs font-mono cursor-pointer"
                                title="Voltar 1 parcela"
                                aria-label="Voltar 1 parcela"
                              >
                                -
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAdjustInstallment(debt, purchase.id, 1)}
                                disabled={purchase.currentInstallment >= purchase.totalInstallments}
                                className="w-7 h-7 rounded bg-neutral-950 border border-neutral-700 text-white hover:bg-neutral-800 disabled:opacity-40 text-xs font-mono cursor-pointer"
                                title="Avançar 1 parcela"
                                aria-label="Avançar 1 parcela"
                              >
                                +
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => onOpenCardDrawer(debt)}
                            className="h-9 px-3 text-xs font-medium text-white hover:bg-neutral-800 bg-neutral-900 border border-neutral-700 rounded-lg inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>Gaveta</span>
                            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        )}
      </div>
    </div>
  );
}
