// User Types
export type UserRole =
    | 'CUSTOMER'
    | 'SERVICE_DESK'
    | 'CONSULTANT'
    | 'CSM'
    | 'FREELANCER'
    | 'ADMIN';

export interface User {
    id: string;
    email: string;
    name: string;
    avatar?: string | null;
    role: UserRole;
    totalPoints: number;
    level: number;
    streak: number;
    lastLoginAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface UserWithStats extends User {
    ticketsCreated?: number;
    ticketsResolved?: number;
    badgesCount?: number;
}
