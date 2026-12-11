import { Queryable } from '../../config/db';
import { Category, Registration, RegistrationRecord } from './registration.types';

const COLUMNS = `
    id,
    student_id AS "studentId",
    name,
    department,
    category,
    payment_amount AS "paymentAmount",
    to_char(payment_date, 'YYYY-MM-DD') AS "paymentDate"
`;

class RegistrationRepo {
    async findAll(db: Queryable, category: Category | null): Promise<Registration[]> {
        const result = await db.query<Registration>(
            `SELECT ${COLUMNS}
             FROM event_registrations
             WHERE ($1::text IS NULL OR category = $1)
             ORDER BY id`,
            [category],
        );
        return result.rows;
    }

    async findById(db: Queryable, id: number): Promise<Registration | null> {
        const result = await db.query<Registration>(
            `SELECT ${COLUMNS} FROM event_registrations WHERE id = $1`,
            [id],
        );
        return result.rows[0] ?? null;
    }

    async insert(db: Queryable, record: RegistrationRecord): Promise<Registration> {
        const result = await db.query<Registration>(
            `INSERT INTO event_registrations
                (student_id, name, department, category, payment_amount, payment_date)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING ${COLUMNS}`,
            [
                record.studentId,
                record.name,
                record.department,
                record.category,
                record.paymentAmount,
                record.paymentDate,
            ],
        );
        const row = result.rows[0];
        if (!row) {
            throw new Error('Insert returned no row');
        }
        return row;
    }

    async update(
        db: Queryable,
        id: number,
        record: RegistrationRecord,
    ): Promise<Registration | null> {
        const result = await db.query<Registration>(
            `UPDATE event_registrations
             SET student_id = $1,
                 name = $2,
                 department = $3,
                 category = $4,
                 payment_amount = $5,
                 payment_date = $6,
                 updated_at = NOW()
             WHERE id = $7
             RETURNING ${COLUMNS}`,
            [
                record.studentId,
                record.name,
                record.department,
                record.category,
                record.paymentAmount,
                record.paymentDate,
                id,
            ],
        );
        return result.rows[0] ?? null;
    }

    async delete(db: Queryable, id: number): Promise<boolean> {
        const result = await db.query(
            'DELETE FROM event_registrations WHERE id = $1',
            [id],
        );
        return (result.rowCount ?? 0) > 0;
    }
}

export const registrationRepo = new RegistrationRepo();