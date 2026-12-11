import mongoose from 'mongoose';

export const EXPENSE_TYPES = ['income', 'expense'];

export const EXPENSE_CATEGORIES = [
  'food',
  'transport',
  'rent',
  'utilities',
  'shopping',
  'health',
  'entertainment',
  'salary',
  'other',
];

const expenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title must be at most 100 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      validate: {
        validator: (value) => Number.isFinite(value) && value > 0,
        message: 'Amount must be greater than 0',
      },
    },
    type: {
      type: String,
      enum: {
        values: EXPENSE_TYPES,
        message: 'Type must be either income or expense',
      },
      required: [true, 'Type is required'],
      default: 'expense',
    },
    category: {
      type: String,
      enum: {
        values: EXPENSE_CATEGORIES,
        message: 'Category must be a valid expense category',
      },
      required: [true, 'Category is required'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'Note must be at most 500 characters'],
    },
  },
  { timestamps: true }
);

expenseSchema.index({ user: 1, date: -1 });

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;
