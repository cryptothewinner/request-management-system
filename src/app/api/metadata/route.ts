
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sapService } from '@/lib/services/sapService';

// GET /api/metadata
export async function GET() {
    try {
        // Get SAP dropdown data + Categories
        const [sapDropdowns, sapCats] = await Promise.all([
            sapService.getDropdowns(),
            sapService.getCategories()
        ]);

        const [statuses, contactTypes] = await Promise.all([
            prisma.status.findMany({ orderBy: { order: 'asc' } }),
            prisma.contactType.findMany({ where: { isActive: true } }),
        ]);

        // Map SAP priorities
        const priorities = sapDropdowns.priorities.map((p: { key: string; text: string }) => ({
            id: p.key,
            name: p.text,
            color: p.key === '1' ? '#ef4444' : p.key === '2' ? '#f97316' : p.key === '3' ? '#eab308' : '#22c55e'
        }));

        // Map SAP ticket types
        const ticketTypes = sapDropdowns.ticketTypes.map((t: { key: string; text: string }) => ({
            id: t.key,
            name: t.text,
            icon: t.key === 'ZINC' ? '🔥' : '📝',
            color: t.key === 'ZINC' ? '#ef4444' : '#3b82f6'
        }));

        return NextResponse.json({
            statuses,
            priorities,
            contactTypes,
            ticketTypes,
            // Use SAP Categories and Support Teams
            categories: sapCats.categories,
            supportTeams: sapCats.supportTeams,
            // SAP Specific Dropdowns
            callReasonsIncident: sapDropdowns.callReasonsIncident,
            callReasonsCR: sapDropdowns.callReasonsCR,
            systems: sapDropdowns.systems,
            impactedUserCounts: sapDropdowns.impactedUserCounts,
            impactedCustomerCounts: sapDropdowns.impactedCustomerCounts,
        });
    } catch (error) {
        console.error('Get metadata error:', error);
        return NextResponse.json(
            { error: 'Failed to load metadata' },
            { status: 500 }
        );
    }
}
