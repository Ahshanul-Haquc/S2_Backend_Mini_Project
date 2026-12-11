import express, { Express } from 'express';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { authenticate } from './middlewares/authenticate';
import { traceId } from './middlewares/traceId';
import authRoutes from './routeModules/auth/auth.routes';
import registrationRoutes from './routeModules/registration/registration.routes';

export function createApp(): Express {
    const app = express();

    app.use(express.json());
    app.use(traceId);
    app.use(authenticate);

    app.get('/health', (_req, res) => {
        res.json({ status: 'ok' });
    });

    app.use('/api/auth', authRoutes);
    app.use('/api/registrations', registrationRoutes);

    app.use(notFoundHandler);
    app.use(errorHandler); // সবার শেষে

    return app;
}