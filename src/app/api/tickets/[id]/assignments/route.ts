
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sapService } from '@/lib/services/sapService';

// POST /api/tickets/[id]/assignments - Create an assignment
export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const userId = request.cookies.get('userId')?.value;
        const userRole = request.cookies.get('userRole')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Fetch user from DB to check role
        const currentUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { role: true, name: true }
        });

        if (!currentUser) {
            return NextResponse.json({ error: 'User not found' }, { status: 401 });
        }

        // Only Service Desk and Admin can assign
        if (currentUser.role !== 'SERVICE_DESK' && currentUser.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const body = await request.json();
        const { assigneeId, categoryId, supportTeamId } = body;

        if (!assigneeId) {
            return NextResponse.json({ error: 'Assignee is required' }, { status: 400 });
        }

        const ticketId = params.id;

        // Fetch assignee name for better mock display
        const assigneeUser = await prisma.user.findUnique({
            where: { id: assigneeId },
            select: { name: true }
        });

        // 1. Call SAP Service to update ticket assignments
        // Pass undefined for status to let sapService handle transition to 'ASSIGN_TO'
        await sapService.updateTicket(ticketId, undefined, {
            // For mock, we're assuming append logic or replace logic depending on SAP impl
            // Here we simulate adding a consultant
            it_danisman: [{
                danisman_no: assigneeId,
                partner_name: assigneeUser?.name || 'Danışman', // Pass name for mock storage
                is_deleted: ''
            }],
            // Update Category/Support Team if provided
            ...(categoryId && { iv_cat2_id: categoryId }),
            ...(supportTeamId && { iv_cat1_id: supportTeamId })
        }, {
            it_danisman: true,
            iv_cat2_id: !!categoryId,
            iv_cat1_id: !!supportTeamId
        }, {
            name: currentUser.name || 'Sistem',
            role: currentUser.role
        });

        // 2. (Optional) Create local assignment record if we were syncing strictly
        // For this hybrid approach, we rely on SAP Service returning the updated list next time.
        // But we might want to return the mock assignment object for immediate UI update.

        const newAssignment = {
            id: `temp-${Date.now()}`,
            assignee: {
                id: assigneeId,
                name: 'Atanan Danışman', // In real app, would fetch user details
                role: 'CONSULTANT'
            },
            status: 'PENDING',
            assignedAt: new Date().toISOString(),
            supportTeam: supportTeamId ? { id: supportTeamId, name: 'Destek Ekibi' } : undefined
        };

        return NextResponse.json({
            success: true,
            message: 'Assignment created',
            assignment: newAssignment
        });

    } catch (error) {
        console.error('Create assignment error:', error);
        return NextResponse.json(
            { error: 'Failed to create assignment' },
            { status: 500 }
        );
    }
}

// DELETE /api/tickets/[id]/assignments - Remove an assignment
export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Fetch user from DB to check role
        const currentUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { role: true, name: true }
        });

        if (!currentUser) {
            return NextResponse.json({ error: 'User not found' }, { status: 401 });
        }

        // Only Service Desk and Admin can delete assignments
        if (currentUser.role !== 'SERVICE_DESK' && currentUser.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const body = await request.json();
        const { assigneeId } = body;

        if (!assigneeId) {
            return NextResponse.json({ error: 'Assignee ID is required' }, { status: 400 });
        }

        const ticketId = params.id;

        // Call SAP Service to mark assignment as deleted
        await sapService.updateTicket(ticketId, undefined, {
            it_danisman: [{
                danisman_no: assigneeId,
                is_deleted: 'X'
            }]
        }, {
            it_danisman: true
        }, {
            name: currentUser.name || 'Sistem',
            role: currentUser.role
        });

        return NextResponse.json({
            success: true,
            message: 'Assignment removed'
        });

    } catch (error) {
        console.error('Delete assignment error:', error);
        return NextResponse.json(
            { error: 'Failed to delete assignment' },
            { status: 500 }
        );
    }
}
