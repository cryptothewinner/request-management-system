import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/leaderboard - Get top users
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const limit = parseInt(searchParams.get('limit') || '20');
        const period = searchParams.get('period') || 'all'; // all, weekly, monthly

        const users = await prisma.user.findMany({
            select: {
                id: true,
                name: true,
                avatar: true,
                role: true,
                totalPoints: true,
                level: true,
                streak: true,
                _count: {
                    select: {
                        badges: true,
                    },
                },
            },
            orderBy: { totalPoints: 'desc' },
            take: limit,
        });

        const leaderboard = users.map((user, index) => ({
            rank: index + 1,
            id: user.id,
            name: user.name,
            avatar: user.avatar,
            role: user.role,
            totalPoints: user.totalPoints,
            level: user.level,
            streak: user.streak,
            badgesCount: user._count.badges,
        }));

        return NextResponse.json({ leaderboard });
    } catch (error) {
        console.error('Leaderboard error:', error);
        return NextResponse.json(
            { error: 'Liderlik tablosu yüklenirken hata oluştu' },
            { status: 500 }
        );
    }
}
