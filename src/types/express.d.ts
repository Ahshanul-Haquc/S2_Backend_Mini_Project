import type { TokenPayload } from '../routeModules/auth/auth.types';

declare global {
    namespace Express {
        interface Request {
            // adding two fields to the Request object in Express
            traceId: string;
            user?: TokenPayload;
        }
    }
}

export {};