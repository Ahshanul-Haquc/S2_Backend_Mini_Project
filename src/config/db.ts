import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { env } from './env';

// পুরো অ্যাপে একটাই Pool
export const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 10,
});

/**
 * Pool এবং PoolClient দুটোই এই shape মেনে চলে।
 * তাই repo একই কোড দিয়ে transaction এর ভেতরে ও বাইরে চলতে পারে।
 */
export interface Queryable {
    query<R extends QueryResultRow = QueryResultRow>(
        text: string,
        values?: unknown[],
    ): Promise<QueryResult<R>>;
}

/**
 * BEGIN / COMMIT / ROLLBACK / release এর বক্সপ্লেট এক জায়গায়।
 * Service এই function ডাকে, তাই transaction নিয়ন্ত্রণ থাকে service এর হাতে।
 */
export async function withTransaction<T>(
    work: (client: PoolClient) => Promise<T>,
): Promise<T> {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await work(client);
        await client.query('COMMIT');
        return result;
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}