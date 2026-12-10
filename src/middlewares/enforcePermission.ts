import { RequestHandler } from 'express';
import asyncHandler from 'express-async-handler';
import { getEnforcer } from '../config/casbin';
import { logger } from '../config/logger';
import { AppError } from '../errors/AppError';

export const enforcePermission = (object: string, action: string): RequestHandler =>
    asyncHandler(async (req, _res, next) => {
        const subject = req.user?.role ?? 'guest';
        const allowed = await getEnforcer().enforce(subject, object, action);

        if (!allowed) {
            logger.warn('Permission denied', {
                traceId: req.traceId,
                subject,
                object,
                action,
            });
            throw subject === 'guest'
                ? new AppError(401, 'Authentication required')
                : new AppError(403, 'You do not have permission to perform this action');
        }

        next();
    });