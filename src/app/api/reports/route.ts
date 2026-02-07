
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sapService } from '@/lib/services/sapService';
import { getSLAStatus } from '@/lib/config/slaConfig';

export async function GET(request: NextRequest) {
    try {
        const userId = request.cookies.get('userId')?.value;
        if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user || !['ADMIN', 'CONSULTANT', 'SERVICE_DESK'].includes(user.role)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        // Fetch all tickets (Mock/SAP)
        // In a real scenario, we might need pagination or date filters.
        // For MVP/Mock, we fetch all.
        const tickets = await sapService.getTicketList(userId);

        // 1. Status Distribution
        const statusMap: Record<string, number> = {};
        tickets.forEach((t: any) => {
            const statusName = t.status.name;
            statusMap[statusName] = (statusMap[statusName] || 0) + 1;
        });
        const ticketsByStatus = Object.entries(statusMap).map(([name, value]) => ({ name, value }));

        // 2. Priority Distribution
        const priorityMap: Record<string, number> = {};
        tickets.forEach((t: any) => {
            const prioName = t.priority?.name || 'Bilinmiyor';
            priorityMap[prioName] = (priorityMap[prioName] || 0) + 1;
        });
        const ticketsByPriority = Object.entries(priorityMap).map(([name, value]) => ({ name, value }));

        // 3. Consultant Performance (Assigned Tickets)
        const consultantMap: Record<string, number> = {};
        tickets.forEach((t: any) => {
            if (t.assignments && t.assignments.length > 0) {
                t.assignments.forEach((a: any) => {
                    const name = a.assignee?.name || 'Bilinmiyor';
                    consultantMap[name] = (consultantMap[name] || 0) + 1;
                });
            }
        });
        const performance = Object.entries(consultantMap)
            .map(([name, tickets]) => ({ name, tickets }))
            .sort((a, b) => b.tickets - a.tickets)
            .slice(0, 10); // Top 10

        // 4. SLA Compliance
        let slaBreached = 0;
        let slaWarning = 0;
        let slaSafe = 0;
        let noSla = 0;

        tickets.forEach((t: any) => {
            if (t.slaDueDate) {
                const status = getSLAStatus(t.slaDueDate);
                if (status === 'BREACHED') slaBreached++;
                else if (status === 'WARNING') slaWarning++;
                else slaSafe++;
            } else {
                noSla++; // Old tickets or no logic
            }
        });

        const slaStats = [
            { name: 'Süre Aşımı', value: slaBreached, color: '#ef4444' },
            { name: 'Riskli', value: slaWarning, color: '#f59e0b' },
            { name: 'Güvenli', value: slaSafe, color: '#10b981' },
        ];


        return NextResponse.json({
            ticketsByStatus,
            ticketsByPriority,
            performance,
            slaStats,
            totalTickets: tickets.length
        });

    } catch (error) {
        console.error('Reports API error:', error);
        return NextResponse.json({ error: 'Server Error' }, { status: 500 });
    }
}
