import React, { useState, useEffect } from 'react';
import { X, Plus, Check } from 'lucide-react';
import { CATEGORY_LIST } from '../data/categories';
import { CategoryId, DebtItem, DebtStatus } from '../types/finance';
import { formatInputCurrency, parseCurrencyInput } from '../utils/formatters';

interface QuickDebtFormProps {
  onAdd: (debt: Omit<DebtItem, 'id' | 'createdAt'>) => void;
}

export function QuickDebtForm({ onAdd }: QuickDebtFormProps) {
  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<CategoryId>('cartao');
  const [status, setStatus] = useState<DebtStatus>('pendente');
  const [dueDay, setDueDay] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const numericAmount = parseCurrencyInput(amountText);

    if (!trimmedName) {
      setError('Digite o nome da dívida (ex: Fatura Nubank, Aluguel).');
      return;
    }
    if (category !== 'cartao' && numericAmount <= 0) {
      setError('Informe um valor maior que zero.');
      return;
    }

    const parsedDue = dueDay.trim() ? Math.min(31, Math.max(1, Number.parseInt(dueDay, 10))) : undefined;

    onAdd({
      name: trimmedName,
      amount: numericAmount,
      category,
      status,
      dueDay: Number.isFinite(parsedDue) ? parsedDue : undefined,
      isRecurring: category === 'cartao' ? true : isRecurring,
    });

    setName('');
    setAmountText('');
    setDueDay('');
    setIsRecurring(false);
    setError(null);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-neutral-950 border border-neutral-800 rounded-xl p-6 h-full flex flex-col justify-between">
      <div>
        <div className="mb-4">
          <h2 className="text-base font-semibold text-white">
            Adicionar Nova Dívida
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            O valor é subtraído automaticamente do seu salário base
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="quick-debt-name" className="block text-xs font-medium text-neutral-300 mb-1.5">
              Nome da dívida ou conta
            </label>
            <input
              id="quick-debt-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Ex: Fatura Cartão, Aluguel, Streaming"
              className="w-full h-10 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="quick-debt-amount" className="block text-xs font-medium text-neutral-300 mb-1.5">
                Valor (R$)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-neutral-400">
                  R$
                </span>
                <input
                  id="quick-debt-amount"
                  type="text"
                  inputMode="decimal"
                  value={amountText}
                  onChange={(e) => {
                    setAmountText(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={category === 'cartao' ? '0,00 (ou use a gaveta)' : '0,00'}
                  className="w-full h-10 pl-9 pr-3 text-sm font-mono tabular-nums bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="quick-debt-category" className="block text-xs font-medium text-neutral-300 mb-1.5">
                Categoria do gasto
              </label>
              <select
                id="quick-debt-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className="w-full h-10 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
              >
                {CATEGORY_LIST.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {category === 'cartao' && (
            <p className="text-xs text-neutral-300 bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2">
              Você pode deixar o valor zerado para abrir a gaveta do cartão e lançar cada compra parcelada separadamente.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-medium text-neutral-300 mb-1.5">
                Situação
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-900 border border-neutral-800 rounded-lg h-10">
                <button
                  type="button"
                  onClick={() => setStatus('pendente')}
                  className={`text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    status === 'pendente'
                      ? 'bg-white text-black'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Pendente
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('pago')}
                  className={`text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    status === 'pago'
                      ? 'bg-white text-black'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Pago
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="quick-debt-due" className="block text-xs font-medium text-neutral-300 mb-1.5">
                Dia de vencimento (opcional)
              </label>
              <input
                id="quick-debt-due"
                type="number"
                min={1}
                max={31}
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                placeholder="Ex: 10"
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
              />
            </div>
          </div>

          {category !== 'cartao' && (
            <label className="flex items-center gap-2.5 text-xs text-neutral-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="w-4 h-4 rounded border-neutral-600 bg-neutral-900 accent-white cursor-pointer"
              />
              <span>Conta fixa mensal (repetir automaticamente nos próximos meses)</span>
            </label>
          )}

          {error && (
            <p className="text-xs font-medium text-red-400 bg-red-950/60 border border-red-900 rounded-lg px-3 py-2" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>

      <button
        type="submit"
        className="mt-5 w-full h-10 px-4 bg-white hover:bg-neutral-200 text-black text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        <span>Adicionar e Subtrair do Salário</span>
      </button>
    </form>
  );
}

interface DebtModalProps {
  isOpen: boolean;
  editingDebt: DebtItem | null;
  onClose: () => void;
  onSave: (debt: Omit<DebtItem, 'id' | 'createdAt'>, existingId?: string) => void;
}

export function DebtModal({ isOpen, editingDebt, onClose, onSave }: DebtModalProps) {
  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<CategoryId>('cartao');
  const [status, setStatus] = useState<DebtStatus>('pendente');
  const [dueDay, setDueDay] = useState('');
  const [notes, setNotes] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasPurchases = Boolean(editingDebt?.purchases && editingDebt.purchases.length > 0);

  useEffect(() => {
    if (isOpen) {
      if (editingDebt) {
        setName(editingDebt.name);
        setAmountText(formatInputCurrency(editingDebt.amount));
        setCategory(editingDebt.category);
        setStatus(editingDebt.status);
        setDueDay(editingDebt.dueDay ? String(editingDebt.dueDay) : '');
        setNotes(editingDebt.notes ?? '');
        setIsRecurring(Boolean(editingDebt.isRecurring));
      } else {
        setName('');
        setAmountText('');
        setCategory('cartao');
        setStatus('pendente');
        setDueDay('');
        setNotes('');
        setIsRecurring(false);
      }
      setError(null);
    }
  }, [isOpen, editingDebt]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const numericAmount = parseCurrencyInput(amountText);

    if (!trimmedName) {
      setError('Informe o nome da dívida.');
      return;
    }
    if (!hasPurchases && category !== 'cartao' && numericAmount <= 0) {
      setError('Informe um valor válido maior que zero.');
      return;
    }

    const parsedDue = dueDay.trim() ? Math.min(31, Math.max(1, Number.parseInt(dueDay, 10))) : undefined;

    onSave(
      {
        name: trimmedName,
        amount: hasPurchases && editingDebt ? editingDebt.amount : numericAmount,
        category,
        status,
        dueDay: Number.isFinite(parsedDue) ? parsedDue : undefined,
        notes: notes.trim() || undefined,
        isRecurring: category === 'cartao' ? true : isRecurring,
        purchases: editingDebt?.purchases,
      },
      editingDebt?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="debt-modal-title"
    >
      <div className="bg-neutral-950 border border-neutral-800 rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800">
          <h3 id="debt-modal-title" className="text-base font-semibold text-white">
            {editingDebt ? 'Editar Dívida' : 'Nova Dívida'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-900 transition-colors cursor-pointer"
            aria-label="Fechar janela"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="modal-debt-name" className="block text-xs font-medium text-neutral-300 mb-1.5">
              Nome da dívida
            </label>
            <input
              id="modal-debt-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Fatura Cartão, Aluguel, Internet"
              className="w-full h-10 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="modal-debt-amount" className="block text-xs font-medium text-neutral-300 mb-1.5">
                Valor (R$)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-neutral-400">
                  R$
                </span>
                <input
                  id="modal-debt-amount"
                  type="text"
                  inputMode="decimal"
                  disabled={hasPurchases}
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                  placeholder={category === 'cartao' ? '0,00 (gaveta)' : '0,00'}
                  className="w-full h-10 pl-9 pr-3 text-sm font-mono tabular-nums bg-neutral-900 border border-neutral-700 rounded-lg text-white disabled:bg-neutral-900/50 disabled:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="modal-debt-category" className="block text-xs font-medium text-neutral-300 mb-1.5">
                Categoria
              </label>
              <select
                id="modal-debt-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className="w-full h-10 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
              >
                {CATEGORY_LIST.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasPurchases && editingDebt?.purchases && (
            <p className="text-xs text-neutral-300 bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2">
              Valor calculado automaticamente pelas {editingDebt.purchases.length} compras dentro da gaveta do cartão.
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-medium text-neutral-300 mb-1.5">Situação</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-900 border border-neutral-800 rounded-lg h-10">
                <button
                  type="button"
                  onClick={() => setStatus('pendente')}
                  className={`text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    status === 'pendente'
                      ? 'bg-white text-black'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Pendente
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('pago')}
                  className={`text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    status === 'pago'
                      ? 'bg-white text-black'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Pago
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="modal-debt-due" className="block text-xs font-medium text-neutral-300 mb-1.5">
                Dia de vencimento
              </label>
              <input
                id="modal-debt-due"
                type="number"
                min={1}
                max={31}
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                placeholder="Ex: 15"
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="modal-debt-notes" className="block text-xs font-medium text-neutral-300 mb-1.5">
              Observação (opcional)
            </label>
            <input
              id="modal-debt-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Parcela 3 de 6"
              className="w-full h-10 px-3 text-sm bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white"
            />
          </div>

          {category !== 'cartao' && (
            <label className="flex items-center gap-2.5 text-xs text-neutral-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="w-4 h-4 rounded border-neutral-600 bg-neutral-900 accent-white cursor-pointer"
              />
              <span>Conta fixa mensal (repetir automaticamente nos próximos meses)</span>
            </label>
          )}

          {error && (
            <p className="text-xs font-medium text-red-400 bg-red-950/60 border border-red-900 rounded-lg px-3 py-2" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 text-sm font-medium text-neutral-300 hover:bg-neutral-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-10 px-4 bg-white hover:bg-neutral-200 text-black text-sm font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>{editingDebt ? 'Salvar Alterações' : 'Adicionar Dívida'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
