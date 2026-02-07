import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Get current user from session
export async function GET(request: NextRequest) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json(
                { error: 'Oturum bulunamadı' },
                { status: 401 }
            );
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
                    },
                },
            },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Kullanıcı bulunamadı' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            user: {
                ...user,
                ticketsCreated: user._count.createdTickets,
                ticketsAssigned: user._count.assignedTickets,
                badgesCount: user._count.badges,
            },
        });
    } catch (error) {
        console.error('Get user error:', error);
        return NextResponse.json(
            { error: 'Kullanıcı bilgileri alınamadı' },
            { status: 500 }
        );
    }
}

// Logout
export async function DELETE(request: NextRequest) {
    const response = NextResponse.json({
        success: true,
        message: 'Çıkış yapıldı',
    });

    response.cookies.delete('userId');

    return response;
}
