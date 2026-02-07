import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get user with stats
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                totalPoints: true,
                level: true,
                streak: true,
                role: true,
                _count: {
                    select: {
                        createdTickets: true,
                        badges: true,
                    },
                },
            },
        });

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        // Get tickets assigned to user (resolved count)
        const resolvedCount = await prisma.ticket.count({
            where: {
                assigneeId: userId,
                status: { isClosed: true },
            },
        });

        // Get in-progress tickets
        const inProgressCount = await prisma.ticket.count({
            where: {
                OR: [
                    { creatorId: userId },
                    { assigneeId: userId },
                ],
                status: { isClosed: false },
            },
        });

        // Get user rank
        const usersAbove = await prisma.user.count({
            where: {
                totalPoints: { gt: user.totalPoints },
            },
        });

        // Get active quests for user
        const userQuests = await prisma.userQuest.findMany({
            where: {
                userId,
                completed: false,
            },
            include: {
                quest: true,
            },
            take: 5,
        });

        // Get recent tickets
        const recentTickets = await prisma.ticket.findMany({
            where: {
                OR: [
                    { creatorId: userId },
                    { assigneeId: userId },
                ],
            },
            include: {
                status: true,
                priority: true,
                category: true,
                ticketType: true,
                creator: {
                    select: { id: true, name: true, avatar: true, role: true },
                },
                assignee: {
                    select: { id: true, name: true, avatar: true, role: true },
                },
            },
            orderBy: { createdAt: 'desc' },
            take: 5,
        });

        // Get quests completed count
        const questsCompleted = await prisma.userQuest.count({
            where: {
                userId,
                completed: true,
            },
        });

        return NextResponse.json({
            stats: {
                totalPoints: user.totalPoints,
                level: user.level,
                streak: user.streak,
                ticketsCreated: user._count.createdTickets,
                ticketsResolved: resolvedCount,
                ticketsInProgress: inProgressCount,
                badgesEarned: user._count.badges,
                questsCompleted,
                rank: usersAbove + 1,
            },
            activeQuests: userQuests.map(uq => ({
                id: uq.quest.id,
                name: uq.quest.name,
                description: uq.quest.description,
                progress: uq.progress,
                target: uq.quest.targetCount,
                points: uq.quest.points,
            })),
            recentTickets,
            role: user.role,
        });
    } catch (error) {
        console.error('Dashboard API error:', error);
        return NextResponse.json(
            { error: 'Failed to load dashboard' },
            { status: 500 }
        );
    }
}
