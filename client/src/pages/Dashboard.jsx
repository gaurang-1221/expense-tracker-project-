import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getExpenses, getExpenseSummary } from '../api/expenseApi.js';
import Spinner from '../components/Spinner.jsx';
import { capitalize, formatCurrency, formatDate, formatMonth } from '../utils/formatters.js';

const CATEGORY_COLORS = [
  '#4f46e5',
  '#06b6d4',
  '#f59e0b',
  '#ef4444',
  '#10b981',
  '#8b5cf6',
  '#ec4899',
  '#64748b',
  '#f97316',
];

function SummaryCard({ title, amount, toneClass }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className={`mt-2 text-2xl font-bold tracking-tight ${toneClass}`}>
        {formatCurrency(amount)}
      </p>
    </div>
  );
}

function EmptyChartState({ message }) {
  return (
    <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}

export default function Dashboard() {
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [summary, setSummary] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;

    const loadDashboard = async () => {
      setLoading(true);
      const filterParams = {};
      if (dateRange.startDate) filterParams.startDate = dateRange.startDate;
      if (dateRange.endDate) filterParams.endDate = dateRange.endDate;

      try {
        const [summaryRes, expensesRes] = await Promise.all([
          getExpenseSummary(filterParams),
          getExpenses({ ...filterParams, limit: 5, page: 1, sortBy: 'date', order: 'desc' }),
        ]);

        if (!ignore) {
          setSummary(summaryRes.data);
          setRecentTransactions(expensesRes.data);
        }
      } catch (error) {
        if (!ignore) {
          toast.error(error.response?.data?.message || 'Failed to load dashboard');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadDashboard();
    return () => {
      ignore = true;
    };
  }, [dateRange.startDate, dateRange.endDate]);

  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setDateRange((prev) => ({ ...prev, [name]: value }));
  };

  const handleClearDates = () => {
    setDateRange({ startDate: '', endDate: '' });
  };

  const hasDateFilter = Boolean(dateRange.startDate || dateRange.endDate);
  const categoryData = (summary?.byCategory || []).map((item) => ({
    ...item,
    label: capitalize(item.category),
  }));
  const monthlyData = (summary?.monthlyTrend || []).map((item) => ({
    ...item,
    label: formatMonth(item.month),
  }));
  const hasMonthlyData = monthlyData.some((m) => m.income > 0 || m.expense > 0);
  const balance = summary?.balance ?? 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Overview of your income, spending, and recent activity.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="startDate" className="block text-xs font-medium text-slate-600">
              From
            </label>
            <input
              id="startDate"
              name="startDate"
              type="date"
              value={dateRange.startDate}
              onChange={handleDateChange}
              className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <div>
            <label htmlFor="endDate" className="block text-xs font-medium text-slate-600">
              To
            </label>
            <input
              id="endDate"
              name="endDate"
              type="date"
              value={dateRange.endDate}
              onChange={handleDateChange}
              className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          {hasDateFilter && (
            <button
              type="button"
              onClick={handleClearDates}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white py-16 shadow-sm">
          <Spinner />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SummaryCard
              title="Total Income"
              amount={summary?.totalIncome ?? 0}
              toneClass="text-emerald-600"
            />
            <SummaryCard
              title="Total Expenses"
              amount={summary?.totalExpense ?? 0}
              toneClass="text-rose-600"
            />
            <SummaryCard
              title="Balance"
              amount={balance}
              toneClass={balance >= 0 ? 'text-slate-900' : 'text-rose-600'}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-semibold text-slate-900">Spending by Category</h2>
              {categoryData.length === 0 ? (
                <EmptyChartState message="No expense data available for this period." />
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height={288}>
                    <PieChart>
                      <Pie
                        data={categoryData}
                        dataKey="total"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={95}
                        paddingAngle={3}
                      >
                        {categoryData.map((entry, idx) => (
                          <Cell
                            key={entry.category}
                            fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(value)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-semibold text-slate-900">
                Income vs Expense (Last 6 Months)
              </h2>
              {!hasMonthlyData ? (
                <EmptyChartState message="No monthly activity recorded in the last 6 months." />
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height={288}>
                    <BarChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value) => formatCurrency(value)} />
                      <Legend />
                      <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Recent Transactions</h2>
              <Link
                to="/transactions"
                className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
              >
                View all
              </Link>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">
                <p className="text-sm text-slate-500">No transactions found.</p>
                <Link
                  to="/transactions"
                  className="mt-2 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-500"
                >
                  Add your first transaction
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentTransactions.map((tx) => {
                  const isIncome = tx.type === 'income';
                  return (
                    <li
                      key={tx._id}
                      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{tx.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {capitalize(tx.category)} · {formatDate(tx.date)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-sm font-semibold ${
                          isIncome ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(tx.amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
