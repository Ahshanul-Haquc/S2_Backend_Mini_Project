import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { authService } from '../routeModules/auth/auth.service';

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header) {
        next();
        return;
    }

    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
        throw new AppError(401, 'Authorization header must be: Bearer <token>');
    }

    req.user = authService.verifyToken(token);
    next();
};