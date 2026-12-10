export const isUniqueViolation = (err: unknown): boolean =>
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: unknown }).code === '23505';