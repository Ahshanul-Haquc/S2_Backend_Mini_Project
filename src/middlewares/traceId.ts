import { randomUUID } from 'crypto';
import { NextFunction, Request, Response } from 'express';

export const traceId = (req: Request, res: Response, next: NextFunction): void => {
    const incoming = req.header('x-trace-id');
    req.traceId = incoming ?? randomUUID();
    res.setHeader('x-trace-id', req.traceId);
    next();
};