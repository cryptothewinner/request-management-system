import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/users/consultants - Get consultants for assignment
export async function GET(request: NextRequest) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Check if user has permission to assign (Service Desk, CSM, Admin)
        const currentUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { role: true },
        });

        if (!currentUser || !['SERVICE_DESK', 'CSM', 'ADMIN'].includes(currentUser.role)) {
            return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
        }

        // Get all consultants (CONSULTANT, CSM, FREELANCER roles)
        const consultants = await prisma.user.findMany({
            where: {
                role: { in: ['CONSULTANT', 'CSM', 'FREELANCER'] },
            },
            select: {
                id: true,
                name: true,
                email: true,
                avatar: true,
                role: true,
                level: true,
                totalPoints: true,
                _count: {
                    select: {
                        assignedTickets: {
                            where: {
                                status: { isClosed: false },
                            },
                        },
                    },
                },
            },
            orderBy: { name: 'asc' },
        });

        return NextResponse.json({
            consultants: consultants.map(c => ({
                id: c.id,
                name: c.name,
                email: c.email,
                avatar: c.avatar,
                role: c.role,
                level: c.level,
                totalPoints: c.totalPoints,
                activeTickets: c._count.assignedTickets,
            })),
        });
    } catch (error) {
        console.error('Get consultants error:', error);
        return NextResponse.json(
            { error: 'Danışmanlar yüklenirken hata oluştu' },
            { status: 500 }
        );
    }
}
