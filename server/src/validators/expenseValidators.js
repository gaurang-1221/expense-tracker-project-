import { body } from 'express-validator';
import { EXPENSE_CATEGORIES, EXPENSE_TYPES } from '../models/Expense.js';

const buildExpenseValidators = ({ isUpdate = false } = {}) => {
  const requiredOrOptional = (chain, requiredMessage) =>
    isUpdate
      ? chain.optional()
      : chain.notEmpty().withMessage(requiredMessage).bail();

  const titleChain = isUpdate
    ? body('title').optional().trim().notEmpty().withMessage('Title cannot be empty')
    : body('title').trim().notEmpty().withMessage('Title is required').bail();

  return [
    titleChain
      .isLength({ max: 100 })
      .withMessage('Title must be at most 100 characters'),

    requiredOrOptional(body('amount'), 'Amount is required')
      .isFloat({ gt: 0 })
      .withMessage('Amount must be greater than 0'),

    body('type')
      .optional()
      .isIn(EXPENSE_TYPES)
      .withMessage(`Type must be one of: ${EXPENSE_TYPES.join(', ')}`),

    requiredOrOptional(body('category'), 'Category is required')
      .isIn(EXPENSE_CATEGORIES)
      .withMessage(`Category must be one of: ${EXPENSE_CATEGORIES.join(', ')}`),

    body('date')
      .optional()
      .isISO8601()
      .withMessage('Date must be a valid ISO 8601 date'),

    body('note')
      .optional()
      .isString()
      .withMessage('Note must be a string')
      .trim()
      .isLength({ max: 500 })
      .withMessage('Note must be at most 500 characters'),
  ];
};

export const createExpenseValidator = buildExpenseValidators({ isUpdate: false });
export const updateExpenseValidator = buildExpenseValidators({ isUpdate: true });
