
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TicketService } from '@/lib/services/ticketService';

// GET /api/tickets/[id] - Get single ticket
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Try SAP Service first (Mock Mode or Real SAP)
        const sapTicket = await TicketService.getTicket(params.id);

        if (sapTicket) {
            // SAP ticket found - return it with embedded assignments/comments
            return NextResponse.json({ ticket: sapTicket });
        }

        // Fallback to Prisma if no SAP ticket found
        const ticket = await prisma.ticket.findUnique({
            where: { id: params.id },
            include: {
                creator: {
                    select: { id: true, name: true, email: true, avatar: true, role: true },
                },
                assignee: {
                    select: { id: true, name: true, email: true, avatar: true, role: true },
                },
                category: true,
                callReason: true,
                contactType: true,
                ticketType: true,
                priority: true,
                status: true,
                comments: {
                    include: {
                        author: {
                            select: { id: true, name: true, avatar: true, role: true },
                        },
                    },
                    orderBy: { createdAt: 'asc' },
                },
                history: {
                    orderBy: { createdAt: 'desc' },
                    take: 20,
                },
            },
        });

        if (!ticket) {
            return NextResponse.json({ error: 'Ticket bulunamadı' }, { status: 404 });
        }

        return NextResponse.json({ ticket });
    } catch (error) {
        console.error('Get ticket error:', error);
        return NextResponse.json(
            { error: 'Ticket yüklenirken hata oluştu' },
            { status: 500 }
        );
    }
}

// PATCH /api/tickets/[id] - Update ticket
export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();

        // Get current user info for history logging (Unified for SAP & Prisma)
        // This ensures both Mock/SAP and Prisma paths have access to the updater's identity
        const currentUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { role: true, name: true },
        });

        // --- Mock/SAP Mode Integration ---
        // If ticket ID starts with 8000 (Mock/SAP pattern) or Mock Mode is enabled
        const isSapTicket = params.id.startsWith('800') || process.env.SAP_MOCK_MODE !== 'false';

        if (isSapTicket) {
            try {
                const result = await TicketService.updateTicket(params.id, body, {
                    name: currentUser?.name || 'Sistem',
                    role: currentUser?.role || 'SYSTEM'
                });

                // Fetch updated ticket to return
                const updatedTicket = await TicketService.getTicket(params.id);

                return NextResponse.json({
                    success: true,
                    ticket: updatedTicket
                });
            } catch (error) {
                console.error('SAP Ticket Update Error:', error);
                return NextResponse.json({ error: 'SAP güncelleme hatası' }, { status: 500 });
            }
        }

        // --- Prisma Logic (Legacy/Non-SAP) ---

        const { statusId, assigneeId, priorityId, categoryId, callReasonId, resolutionNote } = body;

        // Get current ticket for history

        // Get current ticket for history
        const currentTicket = await prisma.ticket.findUnique({
            where: { id: params.id },
            include: { status: true, priority: true, assignee: true, category: true, callReason: true, creator: true },
        });

        if (!currentTicket) {
            return NextResponse.json({ error: 'Ticket bulunamadı' }, { status: 404 });
        }

        // Build update data and history entries
        const updateData: Record<string, unknown> = {};
        const historyEntries: { field: string; oldValue: string; newValue: string }[] = [];
        let newAssigneeForNotification: { id: string; name: string } | null = null;

        // Handle assignee change - Service Desk assigns to Consultant
        if (assigneeId !== undefined && assigneeId !== currentTicket.assigneeId) {
            const newAssignee = assigneeId ? await prisma.user.findUnique({ where: { id: assigneeId } }) : null;
            updateData.assigneeId = assigneeId || null;

            if (newAssignee) {
                newAssigneeForNotification = { id: newAssignee.id, name: newAssignee.name };
            }

            historyEntries.push({
                field: 'Atanan',
                oldValue: currentTicket.assignee?.name || 'Atanmamış',
                newValue: newAssignee?.name || 'Atanmamış',
            });

            // Auto-change status to ASSIGN_TO when assigning
            if (assigneeId && currentTicket.status.code === 'OPEN') {
                const assignToStatus = await prisma.status.findUnique({ where: { code: 'ASSIGN_TO' } });
                if (assignToStatus) {
                    updateData.statusId = assignToStatus.id;
                    historyEntries.push({
                        field: 'Durum',
                        oldValue: currentTicket.status.name,
                        newValue: assignToStatus.name,
                    });
                }
            }
        }

        // Handle status change
        if (statusId && statusId !== currentTicket.statusId && !updateData.statusId) {
            const newStatus = await prisma.status.findUnique({ where: { id: statusId } });
            updateData.statusId = statusId;

            if (newStatus?.isClosed) {
                updateData.resolvedAt = new Date();
            }

            historyEntries.push({
                field: 'Durum',
                oldValue: currentTicket.status.name,
                newValue: newStatus?.name || '',
            });
        }

        // Handle category change - Service Desk selects category
        if (categoryId && categoryId !== currentTicket.categoryId) {
            const newCategory = await prisma.category.findUnique({ where: { id: categoryId } });
            updateData.categoryId = categoryId;
            historyEntries.push({
                field: 'Kategori',
                oldValue: currentTicket.category.name,
                newValue: newCategory?.name || '',
            });
        }

        // Handle call reason change
        if (callReasonId && callReasonId !== currentTicket.callReasonId) {
            const newCallReason = await prisma.callReason.findUnique({ where: { id: callReasonId } });
            updateData.callReasonId = callReasonId;
            historyEntries.push({
                field: 'Çağrı Nedeni',
                oldValue: currentTicket.callReason.name,
                newValue: newCallReason?.name || '',
            });
        }

        // Handle priority change
        if (priorityId && priorityId !== currentTicket.priorityId) {
            const newPriority = await prisma.priority.findUnique({ where: { id: priorityId } });
            updateData.priorityId = priorityId;
            historyEntries.push({
                field: 'Öncelik',
                oldValue: currentTicket.priority.name,
                newValue: newPriority?.name || '',
            });
        }

        // Update ticket
        const ticket = await prisma.ticket.update({
            where: { id: params.id },
            data: updateData,
            include: {
                creator: { select: { id: true, name: true, email: true, avatar: true, role: true } },
                assignee: { select: { id: true, name: true, email: true, avatar: true, role: true } },
                category: true,
                callReason: true,
                contactType: true,
                ticketType: true,
                status: true,
                priority: true,
            },
        });

        return NextResponse.json({ success: true, ticket });
    } catch (error) {
        console.error('Update ticket error:', error);
        return NextResponse.json(
            { error: 'Ticket güncellenirken hata oluştu' },
            { status: 500 }
        );
    }
}
