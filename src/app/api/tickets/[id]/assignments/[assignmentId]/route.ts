import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { cookies } from 'next/headers';

// GET /api/tickets/[id]/assignments/[assignmentId] - Get a specific assignment
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string; assignmentId: string } }
) {
    try {
        const assignment = await prisma.ticketAssignment.findUnique({
            where: { id: params.assignmentId },
            include: {
                assignee: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        avatar: true,
                        role: true,
                        level: true,
                    },
                },
                category: {
                    select: {
                        id: true,
                        name: true,
                        color: true,
                        icon: true,
                    },
                },
            },
        });

        if (!assignment) {
            return NextResponse.json({ error: 'Atama bulunamadı' }, { status: 404 });
        }

        return NextResponse.json(assignment);
    } catch (error) {
        console.error('Error fetching assignment:', error);
        return NextResponse.json(
            { error: 'Atama yüklenemedi' },
            { status: 500 }
        );
    }
}

// PATCH /api/tickets/[id]/assignments/[assignmentId] - Update an assignment (effort, status)
export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string; assignmentId: string } }
) {
    try {
        const cookieStore = await cookies();
        const userId = cookieStore.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Oturum açmanız gerekiyor' }, { status: 401 });
        }

        const currentAssignment = await prisma.ticketAssignment.findUnique({
            where: { id: params.assignmentId },
            include: {
                assignee: true,
                category: true,
                ticket: { include: { status: true } },
            },
        });

        if (!currentAssignment) {
            return NextResponse.json({ error: 'Atama bulunamadı' }, { status: 404 });
        }

        // Check if user has permission (admin, service desk, or the assigned consultant)
        const currentUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { role: true },
        });

        const isAdmin = currentUser && ['SERVICE_DESK', 'CSM', 'ADMIN'].includes(currentUser.role);
        const isAssignee = currentAssignment.assigneeId === userId;

        if (!isAdmin && !isAssignee) {
            return NextResponse.json({ error: 'Bu işlem için yetkiniz yok' }, { status: 403 });
        }

        const body = await request.json();
        const { effortHours, effortMinutes, effortNote, status } = body;

        // Build update data
        const updateData: {
            effortHours?: number;
            effortMinutes?: number;
            effortNote?: string | null;
            status?: string;
            completedAt?: Date | null;
            pointsAwarded?: number;
        } = {};

        if (effortHours !== undefined) updateData.effortHours = parseInt(effortHours) || 0;
        if (effortMinutes !== undefined) updateData.effortMinutes = parseInt(effortMinutes) || 0;
        if (effortNote !== undefined) updateData.effortNote = effortNote;

        // Status change handling
        if (status && status !== currentAssignment.status) {
            updateData.status = status;

            // When assignment is completed
            if (status === 'COMPLETED' && currentAssignment.status !== 'COMPLETED') {
                updateData.completedAt = new Date();

                // Calculate points based on effort
                const totalMinutes = (updateData.effortHours ?? currentAssignment.effortHours) * 60 +
                    (updateData.effortMinutes ?? currentAssignment.effortMinutes);

                // Base: 50 points per hour, minimum 10 points
                const earnedPoints = Math.max(10, Math.round((totalMinutes / 60) * 50));
                updateData.pointsAwarded = earnedPoints;

                // Award points to the consultant
                await prisma.pointTransaction.create({
                    data: {
                        userId: currentAssignment.assigneeId,
                        points: earnedPoints,
                        reason: `${currentAssignment.category.name} kategorisi tamamlandı`,
                        referenceType: 'ASSIGNMENT_COMPLETE',
                        referenceId: params.assignmentId,
                    },
                });

                await prisma.user.update({
                    where: { id: currentAssignment.assigneeId },
                    data: { totalPoints: { increment: earnedPoints } },
                });

                // Create notification
                await prisma.notification.create({
                    data: {
                        userId: currentAssignment.assigneeId,
                        type: 'POINTS_EARNED',
                        title: 'Puan Kazandınız!',
                        message: `${currentAssignment.category.name} kategorisini tamamlayarak ${earnedPoints} puan kazandınız.`,
                        link: `/profile`,
                    },
                });
            }

            // When assignment moved to WIP
            if (status === 'WIP' && currentAssignment.status === 'PENDING') {
                // Check if ticket should move to WIP status
                const wipStatus = await prisma.status.findFirst({ where: { code: 'WIP' } });
                const assignToStatus = await prisma.status.findFirst({ where: { code: 'ASSIGN_TO' } });

                if (wipStatus && currentAssignment.ticket.statusId === assignToStatus?.id) {
                    await prisma.ticket.update({
                        where: { id: params.id },
                        data: { statusId: wipStatus.id },
                    });

                    await prisma.ticketHistory.create({
                        data: {
                            ticketId: params.id,
                            field: 'status',
                            oldValue: 'ASSIGN_TO',
                            newValue: 'WIP',
                            changedBy: userId,
                        },
                    });
                }
            }

            // Create history entry for status change
            await prisma.ticketHistory.create({
                data: {
                    ticketId: params.id,
                    field: 'assignment_status',
                    oldValue: `${currentAssignment.assignee.name}: ${currentAssignment.status}`,
                    newValue: `${currentAssignment.assignee.name}: ${status}`,
                    changedBy: userId,
                },
            });
        }

        // Update the assignment
        const updatedAssignment = await prisma.ticketAssignment.update({
            where: { id: params.assignmentId },
            data: updateData,
            include: {
                assignee: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        avatar: true,
                        role: true,
                        level: true,
                    },
                },
                category: {
                    select: {
                        id: true,
                        name: true,
                        color: true,
                        icon: true,
                    },
                },
            },
        });

        return NextResponse.json(updatedAssignment);
    } catch (error) {
        console.error('Error updating assignment:', error);
        return NextResponse.json(
            { error: 'Atama güncellenemedi' },
            { status: 500 }
        );
    }
}

// DELETE /api/tickets/[id]/assignments/[assignmentId] - Remove an assignment
export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string; assignmentId: string } }
) {
    try {
        const cookieStore = await cookies();
        const userId = cookieStore.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Oturum açmanız gerekiyor' }, { status: 401 });
        }

        // Check if user has admin permission
        const currentUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { role: true },
        });

        if (!currentUser || !['SERVICE_DESK', 'CSM', 'ADMIN'].includes(currentUser.role)) {
            return NextResponse.json({ error: 'Bu işlem için yetkiniz yok' }, { status: 403 });
        }

        const assignment = await prisma.ticketAssignment.findUnique({
            where: { id: params.assignmentId },
            include: {
                assignee: true,
                category: true,
            },
        });

        if (!assignment) {
            return NextResponse.json({ error: 'Atama bulunamadı' }, { status: 404 });
        }

        // Create history entry before deletion
        await prisma.ticketHistory.create({
            data: {
                ticketId: params.id,
                field: 'assignment_removed',
                oldValue: `${assignment.assignee.name} - ${assignment.category.name}`,
                newValue: null,
                changedBy: userId,
            },
        });

        // Delete the assignment
        await prisma.ticketAssignment.delete({
            where: { id: params.assignmentId },
        });

        return NextResponse.json({ success: true, message: 'Atama silindi' });
    } catch (error) {
        console.error('Error deleting assignment:', error);
        return NextResponse.json(
            { error: 'Atama silinemedi' },
            { status: 500 }
        );
    }
}
