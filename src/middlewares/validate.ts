import { NextFunction, Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { AppError } from '../errors/AppError';

export const validate = (req: Request, _res: Response, next: NextFunction): void => {
    const result = validationResult(req);
    if (!result.isEmpty()) {
        throw new AppError(400, 'Validation failed', result.array());
    }
    next();
};