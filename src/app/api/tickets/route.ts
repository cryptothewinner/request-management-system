import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TicketService } from '@/lib/services/ticketService';
import { sapService } from '@/lib/services/sapService';

// GET /api/tickets - List all tickets with filters
// GET /api/tickets - List all tickets with filters
export async function GET(request: NextRequest) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get('page') || '1');
        const pageSize = parseInt(searchParams.get('pageSize') || '20');
        const search = searchParams.get('search');

        // Fetch from SAP via Service
        // Note: Filtering logic might need to move to Service if SAP supports OData $filter
        // For now, fetching list and filtering in memory for Mock
        let tickets = await TicketService.getTicketsForUser(userId);

        // Client-side filtering (Mocking SAP OData filters)
        if (search) {
            const lowerSearch = search.toLowerCase();
            tickets = tickets.filter((t: any) =>
                t.title.toLowerCase().includes(lowerSearch) ||
                t.ticketNumber.toLowerCase().includes(lowerSearch)
            );
        }

        const total = tickets.length;
        const slicedTickets = tickets.slice((page - 1) * pageSize, page * pageSize);

        return NextResponse.json({
            items: slicedTickets,
            total,
            page,
            pageSize,
            totalPages: Math.ceil(total / pageSize),
        });
    } catch (error) {
        console.error('Get tickets error:', error);
        return NextResponse.json(
            { error: 'Failed to load tickets' },
            { status: 500 }
        );
    }
}

// POST /api/tickets - Create new ticket (SAP + Local Gamification)
export async function POST(request: NextRequest) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const {
            title,
            description,
            categoryId,
            callReasonId,
            contactTypeId,
            ticketTypeId,
            priorityId,
        } = body;

        // Validation
        if (!title || !description) {
            return NextResponse.json(
                { error: 'Başlık ve açıklama zorunludur' },
                { status: 400 }
            );
        }

        // Determine ticket type for SAP (ZINC = Incident, ZCR = Change Request)
        // Map from local ticketTypeId or use default
        let sapType: 'INCIDENT' | 'CR' = 'INCIDENT';
        if (ticketTypeId) {
            const ticketType = await prisma.ticketType.findUnique({ where: { id: ticketTypeId } });
            if (ticketType?.name?.includes('Değişiklik') || ticketType?.name?.includes('CR')) {
                sapType = 'CR';
            }
        }

        // Get current user info for SAP Reporter field
        const currentUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { name: true, email: true, role: true }
        });
        const sapReporter = currentUser?.name || currentUser?.email || userId;

        // ============================================
        // STEP 1: Create Ticket in SAP Backend
        // ============================================
        console.log('[Ticket Create] Calling SAP createTicket...', { title, sapType, sapReporter });

        const sapResult = await sapService.createTicket({
            title,
            description,
            type: sapType,
            creatorId: sapReporter,
            creatorRole: currentUser?.role || 'CUSTOMER',
            priority: priorityId,
            categoryId: categoryId,
            supportTeamId: body.supportTeamId,
            callReasonId: callReasonId,
            urgency: body.urgency,      // Etkilenen Kullanıcı
            impact: body.impact,        // Etkilenen Müşteri
            systemId: body.systemId,    // Sistem
            referenceNo: body.referenceNo, // Ref No
            attachments: body.attachments || []
        });

        // Extract SAP Object ID from response
        const sapObjectId = sapResult?.d?.ObjectId || sapResult?.ObjectId || `MOCK-${Date.now()}`;
        console.log('[Ticket Create] SAP Response:', { sapObjectId });

        // ============================================
        // STEP 2: Local Gamification (Points, Quests)
        // ============================================

        // Award points for creating ticket
        await prisma.pointTransaction.create({
            data: {
                userId,
                points: 10,
                reason: 'Ticket oluşturma',
                referenceType: 'TICKET',
                referenceId: sapObjectId,
            },
        });

        // Update user points
        await prisma.user.update({
            where: { id: userId },
            data: { totalPoints: { increment: 10 } },
        });

        // Update quest progress
        const activeQuest = await prisma.userQuest.findFirst({
            where: {
                userId,
                quest: { targetAction: 'CREATE_TICKET' },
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

            // Award quest points if completed
            if (completed && quest) {
                await prisma.pointTransaction.create({
                    data: {
                        userId,
                        points: quest.points,
                        reason: `Görev tamamlandı: ${quest.name}`,
                        referenceType: 'QUEST',
                        referenceId: quest.id,
                    },
                });

                await prisma.user.update({
                    where: { id: userId },
                    data: { totalPoints: { increment: quest.points } },
                });

                // Create notification
                await prisma.notification.create({
                    data: {
                        userId,
                        type: 'QUEST_COMPLETE',
                        title: 'Görev Tamamlandı! 🎉',
                        message: `"${quest.name}" görevini tamamladınız ve ${quest.points} puan kazandınız!`,
                        link: '/achievements',
                    },
                });
            }
        }

        // ============================================
        // STEP 3: Return Success Response
        // ============================================
        return NextResponse.json({
            success: true,
            ticket: {
                id: sapObjectId,
                ticketNumber: sapObjectId,
                title,
                description,
                status: { name: 'Açık', code: 'E0001', color: '#3b82f6' },
                ticketType: { name: sapType === 'INCIDENT' ? 'Incident' : 'Change Request' },
                createdAt: new Date().toISOString(),
                message: 'Ticket SAP sisteminde oluşturuldu'
            },
        }, { status: 201 });
    } catch (error) {
        console.error('Create ticket error:', error);
        return NextResponse.json(
            { error: 'Ticket oluşturulurken bir hata oluştu' },
            { status: 500 }
        );
    }
}

