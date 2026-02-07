import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

// GET /api/profile - Get current user profile
export async function GET(request: NextRequest) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                name: true,
                avatar: true,
                role: true,
                totalPoints: true,
                level: true,
                streak: true,
                lastLoginAt: true,
                createdAt: true,
                _count: {
                    select: {
                        createdTickets: true,
                        assignedTickets: true,
                        badges: true,
                        comments: true,
                    },
                },
            },
        });

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        // Get resolved tickets count for consultants
        const resolvedTickets = await prisma.ticket.count({
            where: {
                assigneeId: userId,
                status: { isClosed: true },
            },
        });

        // Get recent badges
        const recentBadges = await prisma.userBadge.findMany({
            where: { userId },
            include: { badge: true },
            orderBy: { earnedAt: 'desc' },
            take: 5,
        });

        return NextResponse.json({
            user: {
                ...user,
                resolvedTickets,
                recentBadges: recentBadges.map(ub => ({
                    id: ub.badge.id,
                    name: ub.badge.name,
                    icon: ub.badge.icon,
                    tier: ub.badge.tier,
                    earnedAt: ub.earnedAt,
                })),
            },
        });
    } catch (error) {
        console.error('Profile error:', error);
        return NextResponse.json(
            { error: 'Profil yüklenirken hata oluştu' },
            { status: 500 }
        );
    }
}

// PATCH /api/profile - Update profile
export async function PATCH(request: NextRequest) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { name, avatar, currentPassword, newPassword } = body;

        const updateData: Record<string, unknown> = {};

        if (name) {
            updateData.name = name;
        }

        if (avatar !== undefined) {
            updateData.avatar = avatar;
        }

        // Password change
        if (currentPassword && newPassword) {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { password: true },
            });

            if (!user) {
                return NextResponse.json({ error: 'User not found' }, { status: 404 });
            }

            const isValidPassword = await bcrypt.compare(currentPassword, user.password);
            if (!isValidPassword) {
                return NextResponse.json(
                    { error: 'Mevcut şifre yanlış' },
                    { status: 400 }
                );
            }

            updateData.password = await bcrypt.hash(newPassword, 10);
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: updateData,
            select: {
                id: true,
                email: true,
                name: true,
                avatar: true,
                role: true,
            },
        });

        return NextResponse.json({ success: true, user: updatedUser });
    } catch (error) {
        console.error('Update profile error:', error);
        return NextResponse.json(
            { error: 'Profil güncellenirken hata oluştu' },
            { status: 500 }
        );
    }
}
