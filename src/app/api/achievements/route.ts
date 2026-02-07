import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/achievements - Get user badges and available badges
export async function GET(request: NextRequest) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get all badges
        const allBadges = await prisma.badge.findMany({
            orderBy: [{ tier: 'asc' }, { pointsRequired: 'asc' }],
        });

        // Get user's earned badges
        const userBadges = await prisma.userBadge.findMany({
            where: { userId },
            include: { badge: true },
        });

        const earnedBadgeIds = userBadges.map(ub => ub.badgeId);

        // Get user's quests
        const userQuests = await prisma.userQuest.findMany({
            where: { userId },
            include: { quest: true },
        });

        // Get active quests not yet assigned to user
        const allQuests = await prisma.quest.findMany({
            where: { isActive: true },
        });

        const assignedQuestIds = userQuests.map(uq => uq.questId);
        const availableQuests = allQuests.filter(q => !assignedQuestIds.includes(q.id));

        // Auto-assign available quests
        for (const quest of availableQuests) {
            await prisma.userQuest.create({
                data: {
                    userId,
                    questId: quest.id,
                    progress: 0,
                    completed: false,
                },
            });
        }

        // Refresh user quests
        const updatedUserQuests = await prisma.userQuest.findMany({
            where: { userId },
            include: { quest: true },
        });

        return NextResponse.json({
            badges: allBadges.map(badge => ({
                ...badge,
                earned: earnedBadgeIds.includes(badge.id),
                earnedAt: userBadges.find(ub => ub.badgeId === badge.id)?.earnedAt,
            })),
            quests: updatedUserQuests.map(uq => ({
                id: uq.quest.id,
                name: uq.quest.name,
                description: uq.quest.description,
                type: uq.quest.type,
                progress: uq.progress,
                target: uq.quest.targetCount,
                points: uq.quest.points,
                completed: uq.completed,
                completedAt: uq.completedAt,
            })),
        });
    } catch (error) {
        console.error('Achievements error:', error);
        return NextResponse.json(
            { error: 'Başarımlar yüklenirken hata oluştu' },
            { status: 500 }
        );
    }
}
