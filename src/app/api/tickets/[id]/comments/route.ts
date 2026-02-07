import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// POST /api/tickets/[id]/comments - Add comment
export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { content, isInternal } = await request.json();

        if (!content?.trim()) {
            return NextResponse.json(
                { error: 'Yorum içeriği gerekli' },
                { status: 400 }
            );
        }

        const comment = await prisma.ticketComment.create({
            data: {
                ticketId: params.id,
                authorId: userId,
                content: content.trim(),
                isInternal: isInternal || false,
            },
            include: {
                author: {
                    select: { id: true, name: true, avatar: true, role: true },
                },
            },
        });

        // Award points for commenting
        await prisma.pointTransaction.create({
            data: {
                userId,
                points: 5,
                reason: 'Yorum yapma',
                referenceType: 'COMMENT',
                referenceId: comment.id,
            },
        });

        await prisma.user.update({
            where: { id: userId },
            data: { totalPoints: { increment: 5 } },
        });

        // Update quest progress
        const activeQuest = await prisma.userQuest.findFirst({
            where: {
                userId,
                quest: { targetAction: 'ADD_COMMENT' },
                completed: false,
            },
        });

        if (activeQuest) {
            const newProgress = activeQuest.progress + 1;
            const quest = await prisma.quest.findUnique({ where: { id: activeQuest.questId } });
            const completed = quest ? newProgress >= quest.targetCount : false;

            await prisma.userQuest.update({
                where: { id: activeQuest.id },
                data: {
                    progress: newProgress,
                    completed,
                    completedAt: completed ? new Date() : null,
                },
            });
        }

        // Add history entry to MockDb for the ticket
        try {
            const { MockDb } = await import('@/lib/persistence/mockDb');
            const tickets = MockDb.read();
            const ticketIndex = tickets.findIndex((t: any) => t.belge_no === params.id);
            if (ticketIndex !== -1) {
                const ticket = tickets[ticketIndex];
                const history = ticket.history || [];
                history.push({
                    id: `hist-${Date.now()}-comment`,
                    action: 'COMMENT_ADDED',
                    description: `Yorum eklendi: "${content.trim().substring(0, 50)}${content.trim().length > 50 ? '...' : ''}"`,
                    user: comment.author.name || 'Kullanıcı',
                    timestamp: new Date().toISOString()
                });
                tickets[ticketIndex].history = history;
                MockDb.write(tickets);
            }
        } catch (e) {
            console.log('Could not update mock history for comment');
        }

        return NextResponse.json({ success: true, comment }, { status: 201 });
    } catch (error) {
        console.error('Add comment error:', error);
        return NextResponse.json(
            { error: 'Yorum eklenirken hata oluştu' },
            { status: 500 }
        );
    }
}

// GET /api/tickets/[id]/comments - Get comments
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const comments = await prisma.ticketComment.findMany({
            where: { ticketId: params.id },
            include: {
                author: {
                    select: { id: true, name: true, avatar: true, role: true },
                },
            },
            orderBy: { createdAt: 'asc' },
        });

        return NextResponse.json({ comments });
    } catch (error) {
        console.error('Get comments error:', error);
        return NextResponse.json(
            { error: 'Yorumlar yüklenirken hata oluştu' },
            { status: 500 }
        );
    }
}
