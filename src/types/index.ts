// Re-export all types
export * from './user';
export * from './ticket';
export * from './gamification';

// Common Types
import { Ticket, User, TicketType, Priority, Status, Organization, Category, CallReason, ContactType } from '@prisma/client';
import { TicketSLA } from '@/lib/config/slaConfig';

export type { Ticket, User, TicketType, Priority, Status, Organization, Category, CallReason, ContactType };

export type TicketWithRelations = Ticket & {
    creator: User;
    assignee?: User | null;
    ticketType?: TicketType;
    priority?: Priority;
    status: Status;
    organization?: Organization | null;
    category?: Category;
    callReason?: CallReason;
    contactType?: ContactType;
    slaDueDate?: Date | string | null;
    sla?: TicketSLA;
    customer?: { id: string; name: string };
    supportTeam?: { id: string; name: string };
    impactUser?: string;
    impactCustomer?: string;
    refNo?: string;
    system?: string;
};

export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}

export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

export interface SelectOption {
    value: string;
    label: string;
    icon?: string;
    color?: string;
}

export interface Notification {
    id: string;
    userId: string;
    type: string;
    title: string;
    message: string;
    link?: string | null;
    isRead: boolean;
    createdAt: Date;
}

// Dashboard Stats
export interface DashboardStats {
    totalTickets: number;
    openTickets: number;
    resolvedTickets: number;
    avgResolutionTime: number;
    slaCompliance: number;
    ticketsByStatus: { status: string; count: number; color: string }[];
    ticketsByCategory: { category: string; count: number }[];
    ticketsTrend: { date: string; created: number; resolved: number }[];
}

export interface UserStats {
    totalPoints: number;
    level: number;
    streak: number;
    ticketsCreated: number;
    ticketsResolved: number;
    ticketsInProgress: number;
    badgesEarned: number;
    questsCompleted: number;
    rank: number;
}
