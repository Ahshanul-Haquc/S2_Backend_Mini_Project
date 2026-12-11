import { body, param, query } from 'express-validator';
import { CATEGORIES } from './registration.types';

export const idParamValidator = [param('id').isInt({ min: 1 })];

export const listValidators = [query('category').optional().isIn([...CATEGORIES])];

export const registrationBodyValidators = [
    body('studentId').isString().trim().notEmpty().isLength({ max: 20 }),
    body('name').isString().trim().notEmpty().isLength({ max: 100 }),
    body('department').isString().trim().notEmpty().isLength({ max: 100 }),
    body('category').isIn([...CATEGORIES]),
    body('paymentDate').isDate({ format: 'YYYY-MM-DD', strictMode: true }),
];