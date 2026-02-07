
import { TicketService } from './ticketService';
import { prisma } from '@/lib/prisma';

export class MailService {

    /**
     * Simulates processing an incoming email
     * @param from - Sender email
     * @param subject - Email subject
     * @param body - Email body
     */
    static async processIncomingMail(from: string, subject: string, body: string) {
        console.log(`Processing mail from ${from}: ${subject}`);

        // 1. Identify User
        const user = await prisma.user.findUnique({ where: { email: from } });
        if (!user) {
            console.log("Sender not recognized. Ignoring or creating guest ticket (if enabled).");
            return;
        }

        // 2. Parse Subject for Ticket ID: [Ticket ID: XXXXX]
        const ticketIdMatch = subject.match(/\[Ticket ID: (.+?)\]/);

        if (ticketIdMatch) {
            const ticketNumber = ticketIdMatch[1];
            // Find ticket by number (assuming internal ID or Number used in subject)
            const ticket = await prisma.ticket.findUnique({ where: { ticketNumber } });

            if (ticket) {
                console.log("Found existing ticket:", ticketNumber);
                // Update ticket
                await prisma.ticketComment.create({
                    data: {
                        content: body,
                        ticketId: ticket.id,
                        authorId: user.id
                    }
                });

                // State transition if needed
                if (ticket.statusId === 'CUSTOMER_ACTION_ID' && user.role === 'CUSTOMER') { // Mock logic for ID
                    await TicketService.transitionStatus(ticket.id, 'APPROVE', user.id); // Or back to AssignTo
                }
                return ticket;
            }
        }

        // 3. Create New Ticket
        console.log("Creating new ticket from mail");
        return TicketService.createTicket({
            title: subject,
            description: body,
            // Defaults
            priorityId: 'DEFAULT_PRIORITY',
            categoryId: 'DEFAULT_CATEGORY'
        }, user.id);
    }
}
