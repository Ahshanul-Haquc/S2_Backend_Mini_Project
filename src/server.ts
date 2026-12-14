import { createApp } from './app';
import { initEnforcer } from './config/casbin';
import { env } from './config/env';
import { logger } from './config/logger';
import redisClient from './config/redis';

async function main(): Promise<void> {
    await initEnforcer();

    const app = createApp();

    await redisClient.connect();

    app.listen(env.PORT, () => {
        logger.info(`Server listening on port ${env.PORT}`);
    });
}

main().catch((err: unknown) => {
    logger.error('Failed to start server', {
        error: err instanceof Error ? err.message : String(err),
    });
    process.exit(1);
});