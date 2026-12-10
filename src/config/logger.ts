import winston from 'winston';
import { env } from './env';

// Structured JSON log. Production এ এখানে Loki transport যোগ হয়।
export const logger = winston.createLogger({
    level: env.LOG_LEVEL,
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
    ),
    transports: [new winston.transports.Console()],
});