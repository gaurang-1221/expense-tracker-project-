import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { createExpense, updateExpense } from '../api/expenseApi.js';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_TYPES,
  capitalize,
  formatDateForInput,
} from '../utils/formatters.js';

const getInitialState = (expense) => ({
  title: expense?.title || '',
  amount: expense?.amount !== undefined ? String(expense.amount) : '',
  type: expense?.type || 'expense',
  category: expense?.category || 'food',
  date: formatDateForInput(expense?.date),
  note: expense?.note || '',
});

const validateExpenseForm = ({ title, amount, type, category, date, note }) => {
  const errors = {};
  const trimmedTitle = title.trim();

  if (!trimmedTitle) {
    errors.title = 'Title is required';
  } else if (trimmedTitle.length > 100) {
    errors.title = 'Title must be at most 100 characters';
  }

  const parsedAmount = Number(amount);
  if (!amount || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    errors.amount = 'Amount must be greater than 0';
  }

  if (!EXPENSE_TYPES.includes(type)) {
    errors.type = 'Please select a valid type';
  }

  if (!EXPENSE_CATEGORIES.includes(category)) {
    errors.category = 'Please select a valid category';
  }

  if (!date) {
    errors.date = 'Date is required';
  }

  if (note && note.trim().length > 500) {
    errors.note = 'Note must be at most 500 characters';
  }

  return errors;
};

export default function ExpenseModal({ initialData, onClose, onSaved }) {
  const isEditing = Boolean(initialData?._id);
  const [formData, setFormData] = useState(() => getInitialState(initialData));
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateExpenseForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const payload = {
      title: formData.title.trim(),
      amount: Number(formData.amount),
      type: formData.type,
      category: formData.category,
      date: formData.date,
      note: formData.note.trim(),
    };

    setIsSubmitting(true);
    try {
      if (isEditing) {
        await updateExpense(initialData._id, payload);
        toast.success('Transaction updated');
      } else {
        await createExpense(payload);
        toast.success('Transaction added');
      }
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save transaction');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="expense-modal-title" className="text-lg font-semibold text-slate-900">
            {isEditing ? 'Edit Transaction' : 'Add Transaction'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            aria-label="Close modal"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
            {EXPENSE_TYPES.map((t) => {
              const active = formData.type === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, type: t }))}
                  className={`rounded-md py-1.5 text-sm font-medium transition ${
                    active
                      ? t === 'income'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-rose-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {capitalize(t)}
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor="tx-title" className="block text-sm font-medium text-slate-700">
              Title
            </label>
            <input
              id="tx-title"
              name="title"
              type="text"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Groceries, Monthly Salary"
              className={`mt-1 block w-full rounded-lg border px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:ring-2 ${
                errors.title
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
                  : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
              }`}
            />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tx-amount" className="block text-sm font-medium text-slate-700">
                Amount
              </label>
              <input
                id="tx-amount"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                value={formData.amount}
                onChange={handleChange}
                placeholder="0.00"
                className={`mt-1 block w-full rounded-lg border px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:ring-2 ${
                  errors.amount
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
                }`}
              />
              {errors.amount && <p className="mt-1 text-xs text-red-600">{errors.amount}</p>}
            </div>

            <div>
              <label htmlFor="tx-date" className="block text-sm font-medium text-slate-700">
                Date
              </label>
              <input
                id="tx-date"
                name="date"
                type="date"
                value={formData.date}
                onChange={handleChange}
                className={`mt-1 block w-full rounded-lg border px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:ring-2 ${
                  errors.date
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
                }`}
              />
              {errors.date && <p className="mt-1 text-xs text-red-600">{errors.date}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="tx-category" className="block text-sm font-medium text-slate-700">
              Category
            </label>
            <select
              id="tx-category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              className={`mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:ring-2 ${
                errors.category
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
                  : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
              }`}
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {capitalize(cat)}
                </option>
              ))}
            </select>
            {errors.category && <p className="mt-1 text-xs text-red-600">{errors.category}</p>}
          </div>

          <div>
            <label htmlFor="tx-note" className="block text-sm font-medium text-slate-700">
              Note <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="tx-note"
              name="note"
              rows={2}
              value={formData.note}
              onChange={handleChange}
              placeholder="Add any extra details..."
              className={`mt-1 block w-full rounded-lg border px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:ring-2 ${
                errors.note
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
                  : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
              }`}
            />
            {errors.note && <p className="mt-1 text-xs text-red-600">{errors.note}</p>}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Saving...
                </>
              ) : isEditing ? (
                'Save Changes'
              ) : (
                'Add Transaction'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
