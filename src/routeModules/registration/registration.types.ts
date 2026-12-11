export type Category = 'regular' | 'VIP';

export const CATEGORIES: readonly Category[] = ['regular', 'VIP'];

export const CATEGORY_FEE: Record<Category, number> = {
    regular: 500,
    VIP: 800,
};

export interface Registration {
    id: number;
    studentId: string;
    name: string;
    department: string;
    category: Category;
    paymentAmount: number;
    paymentDate: string; // YYYY-MM-DD
}

export interface RegistrationInput {
    studentId: string;
    name: string;
    department: string;
    category: Category;
    paymentDate: string;
}

export interface RegistrationRecord extends RegistrationInput {
    paymentAmount: number;
}