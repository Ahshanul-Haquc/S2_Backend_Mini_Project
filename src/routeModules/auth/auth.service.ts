import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../../config/db';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { AppError } from '../../errors/AppError';
import { isUniqueViolation } from '../../utils/pgErrors';
import { authRepo } from './auth.repo';
import { AuthResult, LoginInput, RegisterInput, TokenPayload, User } from './auth.types';

// jwt.verify এর ফল string | JwtPayload, তাই type guard দিয়ে সংকুচিত করি
const isTokenPayload = (value: unknown): value is TokenPayload =>
    typeof value === 'object' &&
    value !== null &&
    'userId' in value &&
    'role' in value &&
    typeof value.userId === 'number' &&
    (value.role === 'admin' || value.role === 'user');

class AuthService {
    async register(input: RegisterInput, traceId: string): Promise<AuthResult> {
        const email = input.email.toLowerCase();

        const existing = await authRepo.findByEmail(pool, email);
        if (existing) {
            throw new AppError(409, 'Email is already registered');
        }

        const passwordHash = await bcrypt.hash(input.password, 10);

        try {
            const user = await authRepo.insert(pool, {
                name: input.name,
                email,
                passwordHash,
            });
            logger.info('User registered', { traceId, userId: user.id });
            return { user, token: this.signToken(user) };
        } catch (err) {
            // দুটো request একসাথে এলে উপরের check ফাঁকি দিতে পারে, তাই DB constraint এও ধরি
            if (isUniqueViolation(err)) {
                throw new AppError(409, 'Email is already registered');
            }
            throw err;
        }
    }

    async login(input: LoginInput, traceId: string): Promise<AuthResult> {
        const record = await authRepo.findByEmail(pool, input.email.toLowerCase());
        const passwordOk = record
            ? await bcrypt.compare(input.password, record.passwordHash)
            : false;

        if (!record || !passwordOk) {
            logger.warn('Failed login attempt', { traceId, email: input.email });
            // কোনটা ভুল তা বলা হয় না (security)
            throw new AppError(401, 'Invalid email or password');
        }

        const user: User = {
            id: record.id,
            name: record.name,
            email: record.email,
            role: record.role,
        };
        logger.info('User logged in', { traceId, userId: user.id });
        return { user, token: this.signToken(user) };
    }

    verifyToken(token: string): TokenPayload {
        try {
            const decoded: unknown = jwt.verify(token, env.JWT_SECRET);
            if (!isTokenPayload(decoded)) {
                throw new AppError(401, 'Invalid token payload');
            }
            return { userId: decoded.userId, role: decoded.role };
        } catch (err) {
            if (err instanceof AppError) {
                throw err;
            }
            throw new AppError(401, 'Invalid or expired token');
        }
    }

    private signToken(user: User): string {
        const payload: TokenPayload = { userId: user.id, role: user.role };
        return jwt.sign(payload, env.JWT_SECRET, {
            expiresIn: env.JWT_EXPIRES_IN_SECONDS,
        });
    }
}

export const authService = new AuthService();