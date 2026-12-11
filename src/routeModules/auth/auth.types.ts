export type Role = 'admin' | 'user';

export interface User {
    id: number;
    name: string;
    email: string;
    role: Role;
}

export interface UserWithPassword extends User {
    passwordHash: string;
}

export interface RegisterInput {
    name: string;
    email: string;
    password: string;
}

export interface LoginInput {
    email: string;
    password: string;
}

export interface CreateUserRecord {
    name: string;
    email: string;
    passwordHash: string;
}

export interface TokenPayload {
    userId: number;
    role: Role;
}

export interface AuthResult {
    user: User;
    token: string;
}