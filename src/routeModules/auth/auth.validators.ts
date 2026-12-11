import { body } from 'express-validator';

export const registerValidators = [
    body('name').isString().trim().notEmpty().isLength({ max: 100 }),
    body('email').isEmail().normalizeEmail(),
    body('password').isString().isLength({ min: 6, max: 72 }),
];

export const loginValidators = [
    body('email').isEmail().normalizeEmail(),
    body('password').isString().notEmpty(),
];