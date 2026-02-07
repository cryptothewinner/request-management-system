import { clsx, type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
    return clsx(inputs);
}

export function formatDate(date: Date | string | null | undefined): string {
    if (!date) return 'Tarih yok';

    try {
        const d = new Date(date);
        if (isNaN(d.getTime())) return 'Geçersiz tarih';

        return new Intl.DateTimeFormat('tr-TR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }).format(d);
    } catch {
        return 'Geçersiz tarih';
    }
}

export function formatRelativeTime(date: Date | string | null | undefined): string {
    if (!date) return 'Tarih yok';

    try {
        const now = new Date();
        const target = new Date(date);

        if (isNaN(target.getTime())) return 'Geçersiz tarih';

        const diffInSeconds = Math.floor((now.getTime() - target.getTime()) / 1000);

        if (diffInSeconds < 60) return 'Az önce';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} dakika önce`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} saat önce`;
        if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} gün önce`;

        return formatDate(date);
    } catch {
        return 'Geçersiz tarih';
    }
}

export function generateTicketNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `TKT-${timestamp}${random}`;
}

export function calculateLevel(points: number): number {
    const levels = [0, 100, 300, 600, 1000, 1500, 2500, 4000, 6000, 10000];
    let level = 1;
    for (let i = 0; i < levels.length; i++) {
        if (points >= levels[i]) {
            level = i + 1;
        }
    }
    return Math.min(level, 10);
}

export function getLevelTitle(level: number): string {
    const titles = [
        'Çaylak',
        'Öğrenci',
        'Asistan',
        'Uzman',
        'Kıdemli Uzman',
        'Baş Uzman',
        'Usta',
        'Büyük Usta',
        'Efsane',
        'Şampiyon'
    ];
    return titles[Math.min(level - 1, titles.length - 1)];
}

export function getPointsForNextLevel(currentPoints: number): { required: number; progress: number } {
    const levels = [0, 100, 300, 600, 1000, 1500, 2500, 4000, 6000, 10000];
    const currentLevel = calculateLevel(currentPoints);

    if (currentLevel >= 10) {
        return { required: 10000, progress: 100 };
    }

    const currentLevelPoints = levels[currentLevel - 1];
    const nextLevelPoints = levels[currentLevel];
    const progressPoints = currentPoints - currentLevelPoints;
    const requiredPoints = nextLevelPoints - currentLevelPoints;
    const progress = Math.floor((progressPoints / requiredPoints) * 100);

    return { required: nextLevelPoints, progress };
}

export function calculateLevelProgress(currentPoints: number): number {
    const { progress } = getPointsForNextLevel(currentPoints);
    return progress;
}

export function getRoleBadgeColor(role: string): string {
    const colors: Record<string, string> = {
        ADMIN: '#ef4444',
        CSM: '#8b5cf6',
        CONSULTANT: '#3b82f6',
        SERVICE_DESK: '#10b981',
        FREELANCER: '#f59e0b',
        CUSTOMER: '#6b7280',
    };
    return colors[role] || '#6b7280';
}

export function getRoleDisplayName(role: string): string {
    const names: Record<string, string> = {
        ADMIN: 'Yönetici',
        CSM: 'CSM',
        CONSULTANT: 'Danışman',
        SERVICE_DESK: 'Servis Masası',
        FREELANCER: 'Freelancer',
        CUSTOMER: 'Müşteri',
    };
    return names[role] || role;
}

export function getStatusColor(statusCode: string): string {
    const colors: Record<string, string> = {
        OPEN: '#3b82f6',
        ASSIGN_TO: '#8b5cf6',
        WIP: '#f59e0b',
        CUSTOMER_ACTION: '#ef4444',
        CLOSED: '#10b981',
    };
    return colors[statusCode] || '#6b7280';
}

export function getPriorityColor(priority: string): string {
    const colors: Record<string, string> = {
        Critical: '#dc2626',
        High: '#ef4444',
        Medium: '#f59e0b',
        Low: '#10b981',
    };
    return colors[priority] || '#6b7280';
}
