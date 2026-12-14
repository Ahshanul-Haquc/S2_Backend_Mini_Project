import { pool, withTransaction } from '../../config/db';
import { logger } from '../../config/logger';
import { AppError } from '../../errors/AppError';
import { isUniqueViolation } from '../../utils/pgErrors';
import { registrationRepo } from './registration.repo';
import redisClient from '../../config/redis';
import {
    CATEGORY_FEE,
    Category,
    Registration,
    RegistrationInput,
    RegistrationRecord,
} from './registration.types';

class RegistrationService {
    async getAll(category: Category | null, traceId: string): Promise<Registration[]> {
        const cashedEventList = await redisClient.get("events:all");

        if (cashedEventList) {
            logger.info('Cache hit for all event registration list', { traceId, category, count: JSON.parse(cashedEventList).length });
            return JSON.parse(cashedEventList);
        }

        logger.info('Cache miss for all event registration list', { traceId, category });

        const rows = await registrationRepo.findAll(pool, category);

        await redisClient.set("events:all", JSON.stringify(rows), {
            EX: 60 * 60, // Caching for 1 hour
        });

        logger.info('Registrations fetched', { traceId, category, count: rows.length });
        return rows;
    }

    async getById(id: number, traceId: string): Promise<Registration> {
        const row = await registrationRepo.findById(pool, id);
        if (!row) {
            logger.warn('Registration not found', { traceId, id });
            throw new AppError(404, 'Registration not found');
        }
        return row;
    }

    async create(input: RegistrationInput, traceId: string): Promise<Registration> {
        const record = this.toRecord(input);

        try {
            const created = await withTransaction((client) =>
                registrationRepo.insert(client, record),
            );

            await redisClient.del("events:all"); // Invalidate cache after creating a new registration

            logger.info('Registration created', {
                traceId,
                id: created.id,
                studentId: created.studentId,
                paymentAmount: created.paymentAmount,
            });
            return created;
        } catch (err) {
            if (isUniqueViolation(err)) {
                throw new AppError(409, 'This student ID is already registered');
            }
            throw err;
        }
    }

    async update(id: number, input: RegistrationInput, traceId: string): Promise<Registration> {
        const record = this.toRecord(input);

        try {
            const updated = await withTransaction(async (client) => {
                const row = await registrationRepo.update(client, id, record);
                if (!row) {
                    throw new AppError(404, 'Registration not found');
                }
                await redisClient.del("events:all"); 
                return row;
            });
            logger.info('Registration updated', { traceId, id });
            return updated;
        } catch (err) {
            if (isUniqueViolation(err)) {
                throw new AppError(409, 'This student ID is already registered');
            }
            throw err;
        }
    }

    async remove(id: number, traceId: string): Promise<void> {
        await withTransaction(async (client) => {
            const deleted = await registrationRepo.delete(client, id);
            if (!deleted) {
                throw new AppError(404, 'Registration not found');
            }
        });
        await redisClient.del("events:all"); 
        logger.info('Registration deleted', { traceId, id });
    }

    private toRecord(input: RegistrationInput): RegistrationRecord {
        return { ...input, paymentAmount: CATEGORY_FEE[input.category] };
    }
}

export const registrationService = new RegistrationService();