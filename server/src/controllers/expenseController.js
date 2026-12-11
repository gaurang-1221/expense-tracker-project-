import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const ALLOWED_FIELDS = ['title', 'amount', 'type', 'category', 'date', 'note'];
const SORT_FIELDS = ['date', 'amount'];
const MAX_LIMIT = 50;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pickExpenseFields = (body) => {
  const payload = {};
  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
};

const parseEndDate = (value) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  // Treat date-only YYYY-MM-DD bounds as inclusive of the entire day.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    parsed.setUTCHours(23, 59, 59, 999);
  }
  return parsed;
};

const buildDateRange = (startDate, endDate) => {
  const dateFilter = {};

  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) {
      dateFilter.$gte = start;
    }
  }

  if (endDate) {
    const end = parseEndDate(endDate);
    if (end) {
      dateFilter.$lte = end;
    }
  }

  return Object.keys(dateFilter).length > 0 ? dateFilter : null;
};

const buildExpenseFilter = (userId, query) => {
  const filter = { user: userId };

  if (query.type) {
    filter.type = query.type;
  }

  if (query.category) {
    filter.category = query.category;
  }

  const dateFilter = buildDateRange(query.startDate, query.endDate);
  if (dateFilter) {
    filter.date = dateFilter;
  }

  if (query.search && query.search.trim()) {
    filter.title = {
      $regex: escapeRegex(query.search.trim()),
      $options: 'i',
    };
  }

  return filter;
};

export const getExpenses = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const sortBy = SORT_FIELDS.includes(req.query.sortBy) ? req.query.sortBy : 'date';
  const sortOrder = req.query.order === 'asc' ? 1 : -1;

  const filter = buildExpenseFilter(req.user._id, req.query);
  const skip = (page - 1) * limit;

  const [expenses, total] = await Promise.all([
    Expense.find(filter)
      .sort({ [sortBy]: sortOrder, _id: sortOrder })
      .skip(skip)
      .limit(limit),
    Expense.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    data: expenses,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export const getExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!expense) {
    return res.status(404).json({ success: false, message: 'Expense not found' });
  }

  return res.status(200).json({ success: true, data: expense });
});

export const createExpense = asyncHandler(async (req, res) => {
  const payload = pickExpenseFields(req.body);
  const expense = await Expense.create({
    ...payload,
    user: req.user._id,
  });

  return res.status(201).json({ success: true, data: expense });
});

export const updateExpense = asyncHandler(async (req, res) => {
  const updates = pickExpenseFields(req.body);

  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    updates,
    { returnDocument: 'after', runValidators: true }
  );

  if (!expense) {
    return res.status(404).json({ success: false, message: 'Expense not found' });
  }

  return res.status(200).json({ success: true, data: expense });
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!expense) {
    return res.status(404).json({ success: false, message: 'Expense not found' });
  }

  return res.status(200).json({
    success: true,
    data: { _id: expense._id },
  });
});

const formatLastSixMonths = (rows, referenceDate) => {
  const byMonth = new Map(rows.map((row) => [row.month, row]));
  const result = [];

  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(
      Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth() - offset, 1)
    );
    const monthKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const entry = byMonth.get(monthKey);

    result.push({
      month: monthKey,
      income: entry ? entry.income : 0,
      expense: entry ? entry.expense : 0,
    });
  }

  return result;
};

export const getExpenseSummary = asyncHandler(async (req, res) => {
  const now = new Date();
  const sixMonthsAgoStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
  const currentMonthEnd = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999)
  );

  const matchStage = {
    user: new mongoose.Types.ObjectId(req.user._id),
  };

  const dateRange = buildDateRange(req.query.startDate, req.query.endDate);
  if (dateRange) {
    matchStage.date = dateRange;
  }

  const [summary] = await Expense.aggregate([
    { $match: matchStage },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalIncome: {
                $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] },
              },
              totalExpense: {
                $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] },
              },
            },
          },
        ],
        byCategory: [
          { $match: { type: 'expense' } },
          {
            $group: {
              _id: '$category',
              total: { $sum: '$amount' },
            },
          },
          {
            $project: {
              _id: 0,
              category: '$_id',
              total: 1,
            },
          },
          { $sort: { total: -1 } },
        ],
        monthlyTrend: [
          {
            $match: {
              date: { $gte: sixMonthsAgoStart, $lte: currentMonthEnd },
            },
          },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
              income: {
                $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] },
              },
              expense: {
                $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] },
              },
            },
          },
          {
            $project: {
              _id: 0,
              month: '$_id',
              income: 1,
              expense: 1,
            },
          },
          { $sort: { month: 1 } },
        ],
      },
    },
  ]);

  const totals = summary?.totals?.[0] || { totalIncome: 0, totalExpense: 0 };
  const totalIncome = totals.totalIncome || 0;
  const totalExpense = totals.totalExpense || 0;

  return res.status(200).json({
    success: true,
    data: {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      byCategory: summary?.byCategory || [],
      monthlyTrend: formatLastSixMonths(summary?.monthlyTrend || [], now),
    },
  });
});
