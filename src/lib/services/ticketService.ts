import { prisma } from '@/lib/prisma';
import { sapService, SapTicket } from './sapService';
import { TicketAction } from '@/types/ticket';

export class TicketService {

    static async getTicket(ticketId: string) {
        // Validasyon: ID SAP formatındaysa (8000...) SAP servisine git
        if (ticketId.startsWith('800') || process.env.SAP_MOCK_MODE !== 'false') {
            try {
                const tickets = await sapService.getTicketList('mockUser'); // Mock user context
                const ticket = tickets.find(t => t.id === ticketId);
                if (ticket) return ticket;
            } catch (e) {
                console.error("SAP Fetch Error", e);
            }
        }
        return null;
    }

    static async getTicketsForUser(userId: string) {
        return sapService.getTicketList(userId);
    }

    static async getDropdowns() {
        return sapService.getDropdowns();
    }

    static async getCategories() {
        return sapService.getCategories();
    }

    static async createTicket(data: any, creatorId: string) {
        const type = data.ticketTypeId === 'ZCR' ? 'CR' : 'INCIDENT';

        return sapService.createTicket({
            title: data.title,
            description: data.description,
            type,
            creatorId,
            priority: data.priorityId,
            categoryId: data.categoryId,
            supportTeamId: data.supportTeamId,
            systemId: data.systemId,
            customerId: data.customerId,
            callReasonId: data.callReasonId,
            urgency: data.urgency,
            impact: data.impact,
            referenceNo: data.referenceNo,
            attachments: data.attachments
        });
    }

    static async updateTicket(ticketId: string, updates: any, updater?: { name: string, role: string }) {
        // Map app updates to SAP structure
        const sapUpdates: any = {};
        const fieldFlags: any = {};

        if (updates.title) {
            sapUpdates.iv_konu = updates.title;
            fieldFlags.iv_konu = true;
        }
        if (updates.description) {
            sapUpdates.iv_aciklama = updates.description;
            fieldFlags.iv_aciklama = true;
        }

        // New Fields Mapping
        if (updates.impactUser) {
            sapUpdates.iv_etkullsay = updates.impactUser;
            fieldFlags.iv_etkullsay = true;
        }
        if (updates.impactCustomer) {
            sapUpdates.iv_etmustsay = updates.impactCustomer;
            fieldFlags.iv_etmustsay = true;
        }
        if (updates.system) {
            sapUpdates.iv_sistem = updates.system;
            fieldFlags.iv_sistem = true;
        }
        if (updates.refNo) {
            sapUpdates.iv_ref_no = updates.refNo;
            fieldFlags.iv_ref_no = true;
        }
        if (updates.priorityId) {
            sapUpdates.iv_oncelik = updates.priorityId;
            fieldFlags.iv_oncelik = true;
        }
        if (updates.categoryId) {
            // Frontend sends categoryId -> Sap uses iv_cat2_id
            sapUpdates.iv_cat2_id = updates.categoryId;
            fieldFlags.iv_cat2_id = true;
        }
        if (updates.supportTeamId) {
            sapUpdates.iv_cat1_id = updates.supportTeamId;
            fieldFlags.iv_cat1_id = true;
        }

        // Handle assignment deletions
        if (updates.deletedAssignments && Array.isArray(updates.deletedAssignments)) {
            console.log('[TicketService] Processing deletedAssignments:', updates.deletedAssignments);
            sapUpdates.it_danisman = updates.deletedAssignments.map((id: string) => ({
                danisman_no: id,
                is_deleted: 'X'
            }));
            fieldFlags.it_danisman = true;
        }

        // Allow adding assignment via update (new feature support)
        if (updates.newAssignments && Array.isArray(updates.newAssignments)) {
            const existing = sapUpdates.it_danisman || [];
            const added = updates.newAssignments.map((a: any) => ({
                danisman_no: a.id,
                partner_name: a.name || 'Danışman',
                is_deleted: ''
            }));
            sapUpdates.it_danisman = [...existing, ...added];
            fieldFlags.it_danisman = true;
        }

        return sapService.updateTicket(
            ticketId,
            updates.statusId, // User Status
            sapUpdates,
            fieldFlags,
            updater
        );
    }
}
