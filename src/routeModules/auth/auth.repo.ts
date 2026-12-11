import { Queryable } from '../../config/db';
import { CreateUserRecord, User, UserWithPassword } from './auth.types';

class AuthRepo {
    async findByEmail(db: Queryable, email: string): Promise<UserWithPassword | null> {
        const result = await db.query<UserWithPassword>(
            `SELECT id, name, email, role, password_hash AS "passwordHash"
             FROM users
             WHERE email = $1`,
            [email],
        );
        return result.rows[0] ?? null;
    }

    async insert(db: Queryable, record: CreateUserRecord): Promise<User> {
        const result = await db.query<User>(
            `INSERT INTO users (name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, name, email, role`,
            [record.name, record.email, record.passwordHash],
        );
        const row = result.rows[0];
        if (!row) {
            throw new Error('User insert returned no row');
        }
        return row;
    }
}

export const authRepo = new AuthRepo();