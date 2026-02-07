// Gamification Types
export type BadgeTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND';
export type QuestType = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'SPECIAL';

export interface Badge {
    id: string;
    name: string;
    description: string;
    icon: string;
    tier: BadgeTier;
    category: string;
    pointsRequired: number;
    condition?: string | null;
}

export interface UserBadge {
    id: string;
    userId: string;
    badgeId: string;
    badge: Badge;
    earnedAt: Date;
}

export interface Quest {
    id: string;
    name: string;
    description: string;
    type: QuestType;
    targetCount: number;
    targetAction: string;
    points: number;
    isActive: boolean;
    startDate?: Date | null;
    endDate?: Date | null;
}

export interface UserQuest {
    id: string;
    userId: string;
    questId: string;
    quest: Quest;
    progress: number;
    completed: boolean;
    completedAt?: Date | null;
    assignedAt: Date;
}

export interface PointTransaction {
    id: string;
    userId: string;
    points: number;
    reason: string;
    referenceType?: string | null;
    referenceId?: string | null;
    createdAt: Date;
}

export interface LevelInfo {
    level: number;
    title: string;
    currentPoints: number;
    requiredPoints: number;
    progress: number;
}

export interface LeaderboardEntry {
    rank: number;
    user: {
        id: string;
        name: string;
        avatar?: string | null;
        role: string;
    };
    totalPoints: number;
    level: number;
    ticketsResolved: number;
}

// Achievement notification
export interface AchievementNotification {
    type: 'BADGE' | 'LEVEL_UP' | 'QUEST_COMPLETE' | 'POINTS';
    title: string;
    description: string;
    icon?: string;
    points?: number;
}
