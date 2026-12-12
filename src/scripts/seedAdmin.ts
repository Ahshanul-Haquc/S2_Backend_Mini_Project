import bcrypt from 'bcryptjs';
import { pool } from '../config/db';

async function seedAdmin(): Promise<void> {
    const name = process.env.ADMIN_NAME ?? 'Super Admin';
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
        throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, 'admin')
         ON CONFLICT (email) DO UPDATE SET role = 'admin', password_hash = EXCLUDED.password_hash`,
        [name, email.toLowerCase(), passwordHash],
    );

    console.log(`Admin ready: ${email}`);
}

seedAdmin()
    .catch((err: unknown) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(() => pool.end());