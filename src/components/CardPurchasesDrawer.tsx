import React, { useState, useEffect, useMemo } from 'react';
import { X, Plus, Trash2, Pencil, Check, CreditCard, CalendarClock } from 'lucide-react';
import { CardPurchase, DebtItem } from '../types/finance';
import {
  formatBRL,
  formatInputCurrency,
  formatMonthLabel,
  parseCurrencyInput,
  shiftMonthKey,
} from '../utils/formatters';

interface CardPurchasesDrawerProps {
  debt: DebtItem | null;
  monthKey: string;
  onClose: () => void;
  onUpdatePurchases: (debtId: string, purchases: CardPurchase[]) => void;
  onGoToInstallments: () => void;
}

export function CardPurchasesDrawer({
  debt,
  monthKey,
  onClose,
  onUpdatePurchases,
  onGoToInstallments,
}: CardPurchasesDrawerProps) {
  const [name, setName] = useState('');
  const [valueMode, setValueMode] = useState<'total' | 'installment'>('total');
  const [amountText, setAmountText] = useState('');
  const [totalInstallmentsText, setTotalInstallmentsText] = useState('1');
  const [currentInstallmentText, setCurrentInstallmentText] = useState('1');
  const [editingPurchaseId, setEditingPurchaseId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName('');
    setValueMode('total');
    setAmountText('');
    setTotalInstallmentsText('1');
    setCurrentInstallmentText('1');
    setEditingPurchaseId(null);
    setError(null);
  }, [debt?.id]);

  useEffect(() => {
    if (!debt) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [debt, onClose]);

  const parsedAmount = useMemo(() => parseCurrencyInput(amountText), [amountText]);
  const totalInst = Math.max(1, Math.min(120, Number.parseInt(totalInstallmentsText, 10) || 1));
  const currentInst = Math.max(
    1,
    Math.min(totalInst, Number.parseInt(currentInstallmentText, 10) || 1)
  );

  const computedInstallmentAmount = useMemo(() => {
    if (parsedAmount <= 0) return 0;
    if (valueMode === 'total') {
      return Math.round((parsedAmount / totalInst) * 100) / 100;
    }
    return parsedAmount;
  }, [parsedAmount, totalInst, valueMode]);

  const computedTotalPurchase = useMemo(() => {
    if (parsedAmount <= 0) return 0;
    if (valueMode === 'total') return parsedAmount;
    return Math.round(parsedAmount * totalInst * 100) / 100;
  }, [parsedAmount, totalInst, valueMode]);

  if (!debt) return null;

  const purchases = debt.purchases ?? [];
  const hasPurchases = purchases.length > 0;
  const purchasesSum = purchases.reduce((acc, p) => acc + p.installmentAmount, 0);
  const displayedTotal = hasPurchases ? purchasesSum : debt.amount;

  const resetForm = () => {
    setName('');
    setValueMode('total');
    setAmountText('');
    setTotalInstallmentsText('1');
    setCurrentInstallmentText('1');
    setEditingPurchaseId(null);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Digite o nome da compra realizada no cartão.');
      return;
    }
    if (computedInstallmentAmount <= 0) {
      setError('Informe um valor maior que zero.');
      return;
    }

    if (editingPurchaseId) {
      const updated = purchases.map((p) =>
        p.id === editingPurchaseId
          ? {
              ...p,
              name: trimmed,
              installmentAmount: computedInstallmentAmount,
              totalInstallments: totalInst,
              currentInstallment: currentInst,
            }
          : p
      );
      onUpdatePurchases(debt.id, updated);
    } else {
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `pur-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const created: CardPurchase = {
        id,
        name: trimmed,
        installmentAmount: computedInstallmentAmount,
        totalInstallments: totalInst,
        currentInstallment: currentInst,
        createdAt: new Date().toISOString(),
      };
      onUpdatePurchases(debt.id, [created, ...purchases]);
    }

    resetForm();
  };

  const handleStartEdit = (purchase: CardPurchase) => {
    setEditingPurchaseId(purchase.id);
    setName(purchase.name);
    setValueMode('installment');
    setAmountText(formatInputCurrency(purchase.installmentAmount));
    setTotalInstallmentsText(String(purchase.totalInstallments));
    setCurrentInstallmentText(String(purchase.currentInstallment));
    setError(null);
  };

  const handleDeletePurchase = (purchaseId: string) => {
    const updated = purchases.filter((p) => p.id !== purchaseId);
    onUpdatePurchases(debt.id, updated);
    if (editingPurchaseId === purchaseId) {
      resetForm();
    }
  };

  const handleAdjustInstallment = (purchaseId: string, delta: number) => {
    const updated = purchases.map((p) => {
      if (p.id !== purchaseId) return p;
      const next = Math.max(1, Math.min(p.totalInstallments, p.currentInstallment + delta));
      return { ...p, currentInstallment: next };
    });
    onUpdatePurchases(debt.id, updated);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-card-title"
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-lg bg-neutral-950 border-l border-neutral-800 h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <CreditCard className="w-3.5 h-3.5 text-white shrink-0" aria-hidden="true" />
              <span>Gaveta de Compras</span>
              <span aria-hidden="true">·</span>
              <span>{formatMonthLabel(monthKey)}</span>
            </div>
            <h2
              id="drawer-card-title"
              className="text-lg font-semibold text-white truncate mt-0.5"
            >
              {debt.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-900 rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label="Fechar gaveta"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Consolidated Total Banner */}
        <div className="px-6 py-4 bg-neutral-900 border-b border-neutral-800 flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="text-xs text-neutral-400">
              Valor consolidado na lista de dívidas
            </div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-red-400 mt-0.5">
              -{formatBRL(displayedTotal)}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onGoToInstallments();
            }}
            className="h-9 px-3 text-xs font-medium text-white bg-neutral-950 border border-neutral-700 hover:bg-neutral-800 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ver Parcelamentos</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4 pb-6 border-b border-neutral-800">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                {editingPurchaseId ? 'Editar compra do cartão' : 'Adicionar compra no cartão'}
              </h3>
              {editingPurchaseId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-medium text-neutral-400 hover:text-white underline underline-offset-2 cursor-pointer"
                >
                  Cancelar edição
                </button>
              )}
            </div>

            <div>
              <label htmlFor="purchase-name" className="block text-xs font-medium text-neutral-300 mb-1.5">
                Nome da compra
              </label>
              <input
                id="purchase-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Ex: Geladeira, Tênis, Mercado, Farmácia"
                className="w-full h-10 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="purchase-amount" className="text-xs font-medium text-neutral-300">
                  {valueMode === 'total' ? 'Valor total da compra (R$)' : 'Valor de cada parcela (R$)'}
                </label>
                <div className="flex items-center gap-1 p-0.5 bg-neutral-900 border border-neutral-800 rounded-md">
                  <button
                    type="button"
                    onClick={() => setValueMode('total')}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      valueMode === 'total'
                        ? 'bg-white text-black'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    Valor Total
                  </button>
                  <button
                    type="button"
                    onClick={() => setValueMode('installment')}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      valueMode === 'installment'
                        ? 'bg-white text-black'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    Valor da Parcela
                  </button>
                </div>
              </div>

              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-neutral-400">
                  R$
                </span>
                <input
                  id="purchase-amount"
                  type="text"
                  inputMode="decimal"
                  value={amountText}
                  onChange={(e) => {
                    setAmountText(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="0,00"
                  className="w-full h-10 pl-9 pr-3 text-sm font-mono tabular-nums bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="purchase-total-inst" className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Quantas parcelas
                </label>
                <input
                  id="purchase-total-inst"
                  type="number"
                  min={1}
                  max={120}
                  value={totalInstallmentsText}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTotalInstallmentsText(val);
                    const num = Number.parseInt(val, 10);
                    if (Number.isFinite(num) && num >= 1 && currentInst > num) {
                      setCurrentInstallmentText(String(num));
                    }
                  }}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
                />
              </div>

              <div>
                <label htmlFor="purchase-curr-inst" className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Parcela atual neste mês
                </label>
                <input
                  id="purchase-curr-inst"
                  type="number"
                  min={1}
                  max={totalInst}
                  value={currentInstallmentText}
                  onChange={(e) => setCurrentInstallmentText(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
                />
              </div>
            </div>

            {parsedAmount > 0 && (
              <div className="px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-lg text-xs text-neutral-300 font-mono tabular-nums flex flex-wrap items-center justify-between gap-2">
                <span>
                  Entra na fatura: <strong className="text-red-400">-{formatBRL(computedInstallmentAmount)}/mês</strong>
                </span>
                <span className="text-neutral-400">
                  {totalInst}x · Total {formatBRL(computedTotalPurchase)}
                </span>
              </div>
            )}

            {error && (
              <p className="text-xs font-medium text-red-400 bg-red-950/60 border border-red-900 rounded-lg px-3 py-2" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-10 px-4 bg-white hover:bg-neutral-200 text-black text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {editingPurchaseId ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Salvar Compra</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Adicionar Compra na Fatura</span>
                </>
              )}
            </button>
          </form>

          {/* Purchases List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">
                Compras incluídas ({purchases.length})
              </h3>
              {hasPurchases && (
                <span className="text-xs font-mono tabular-nums text-red-400 font-medium">
                  Soma: -{formatBRL(purchasesSum)}
                </span>
              )}
            </div>

            {!hasPurchases ? (
              <div className="p-6 bg-neutral-900 border border-neutral-800 rounded-xl text-center">
                <p className="text-sm font-medium text-neutral-200">
                  Nenhuma compra detalhada nesta fatura
                </p>
                <p className="text-xs text-neutral-400 mt-1">
                  {debt.amount > 0
                    ? `Valor manual atual: -${formatBRL(debt.amount)}. Ao adicionar a primeira compra acima, a fatura passará a somar automaticamente as compras listadas.`
                    : 'Adicione suas compras no formulário acima para somar tudo em uma única dívida.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-neutral-800 border border-neutral-800 rounded-xl overflow-hidden">
                {purchases.map((p) => {
                  const remaining = Math.max(0, p.totalInstallments - p.currentInstallment);
                  const payoffMonth = shiftMonthKey(monthKey, remaining);
                  return (
                    <div key={p.id} className="p-4 bg-neutral-950 hover:bg-neutral-900/70 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">
                            {p.name}
                          </div>
                          <div className="text-xs text-neutral-400 mt-0.5 font-mono tabular-nums">
                            {p.totalInstallments === 1 ? (
                              <span>À vista (1/1)</span>
                            ) : (
                              <>
                                <span>
                                  Parcela {p.currentInstallment}/{p.totalInstallments}
                                </span>{' '}
                                <span aria-hidden="true">·</span>{' '}
                                <span className={remaining === 0 ? 'text-emerald-400 font-medium' : 'text-neutral-300'}>
                                  {remaining === 0
                                    ? 'Última parcela'
                                    : `Faltam ${remaining} (${formatMonthLabel(payoffMonth)})`}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-sm font-mono tabular-nums font-semibold text-red-400">
                            -{formatBRL(p.installmentAmount)}
                          </div>
                          {p.totalInstallments > 1 && (
                            <div className="text-[11px] font-mono tabular-nums text-neutral-500">
                              Total {formatBRL(p.installmentAmount * p.totalInstallments)}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-neutral-800/80">
                        {p.totalInstallments > 1 ? (
                          <div className="flex items-center gap-1.5 text-xs text-neutral-400">
                            <span>Parcela:</span>
                            <button
                              type="button"
                              onClick={() => handleAdjustInstallment(p.id, -1)}
                              disabled={p.currentInstallment <= 1}
                              className="w-6 h-6 rounded border border-neutral-700 bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-40 font-mono cursor-pointer"
                              aria-label="Voltar uma parcela"
                            >
                              -
                            </button>
                            <span className="font-mono tabular-nums font-medium text-white px-1">
                              {p.currentInstallment}/{p.totalInstallments}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAdjustInstallment(p.id, 1)}
                              disabled={p.currentInstallment >= p.totalInstallments}
                              className="w-6 h-6 rounded border border-neutral-700 bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-40 font-mono cursor-pointer"
                              aria-label="Avançar uma parcela"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-neutral-500">Pagamento único</span>
                        )}

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(p)}
                            className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-md cursor-pointer"
                            aria-label={`Editar ${p.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePurchase(p.id)}
                            className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-red-950/60 rounded-md cursor-pointer"
                            aria-label={`Excluir ${p.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
