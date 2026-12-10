import path from 'path';
import { Enforcer, newEnforcer } from 'casbin';
import PostgresAdapter from 'casbin-pg-adapter';
import { env } from './env';
import { logger } from './logger';

let enforcer: Enforcer | null = null;

// Policy গুলো DB তে (casbin_rule টেবিলে) সংরক্ষিত হয়
const POLICIES: string[][] = [
    ['guest', 'registrations', 'read'],
    ['admin', 'registrations', 'create'],
    ['admin', 'registrations', 'update'],
    ['admin', 'registrations', 'delete'],
];

// role hierarchy: user guest এর সব পারে, admin user এর সব পারে
const ROLE_LINKS: string[][] = [
    ['user', 'guest'],
    ['admin', 'user'],
];

export async function initEnforcer(): Promise<Enforcer> {
    const adapter = await PostgresAdapter.newAdapter({
        connectionString: env.DATABASE_URL,
    });

    const instance = await newEnforcer(
        path.resolve(process.cwd(), 'casbin/model.conf'),
        adapter,
    );

    // আগে থেকে থাকলে addPolicy false দেয়, তাই বারবার চালালেও সমস্যা নেই
    for (const policy of POLICIES) {
        await instance.addPolicy(...policy);
    }
    for (const link of ROLE_LINKS) {
        await instance.addGroupingPolicy(...link);
    }

    enforcer = instance;
    logger.info('Casbin enforcer initialised');
    return instance;
}

export function getEnforcer(): Enforcer {
    if (!enforcer) {
        throw new Error('Casbin enforcer is not initialised');
    }
    return enforcer;
}