import { Router } from 'express';
import {
  getExpenses,
  getExpenseSummary,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
} from '../controllers/expenseController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createExpenseValidator,
  updateExpenseValidator,
} from '../validators/expenseValidators.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(getExpenses)
  .post(createExpenseValidator, validate, createExpense);

router.get('/summary', getExpenseSummary);

router
  .route('/:id')
  .get(getExpense)
  .put(updateExpenseValidator, validate, updateExpense)
  .patch(updateExpenseValidator, validate, updateExpense)
  .delete(deleteExpense);

export default router;
