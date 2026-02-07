'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import styles from './page.module.css';
import { formatRelativeTime } from '@/lib/utils';

interface Ticket {
    id: string;
    ticketNumber: string;
    title: string;
    createdAt: string;
    updatedAt: string;
    status: { id: string; name: string; color: string; code: string };
    priority: { id: string; name: string; color: string };
    category: { id: string; name: string; icon?: string };
    ticketType: { id: string; name: string; icon?: string };
    assignee?: { id: string; name: string; role: string };
    creator: { id: string; name: string };
}

interface UserInfo {
    role: string;
}

export default function MyTicketsPage() {
    const [tickets, setTickets] = useState<Ticket[]>([]);
    const [loading, setLoading] = useState(true);
    const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
    const [filter, setFilter] = useState<'all' | 'created' | 'assigned'>('all');
    const [statusFilter, setStatusFilter] = useState<string>('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Get user info
                const meRes = await fetch('/api/auth/me');
                const meData = await meRes.json();
                setUserInfo(meData.user);

                // Get my tickets
                const ticketsRes = await fetch('/api/tickets?myTickets=true');
                const ticketsData = await ticketsRes.json();
                setTickets(ticketsData.items || []);
            } catch (error) {
                console.error('Error loading tickets:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const isConsultant = userInfo && ['CONSULTANT', 'SERVICE_DESK', 'CSM', 'ADMIN'].includes(userInfo.role);

    const filteredTickets = tickets.filter(ticket => {
        // Role-based filtering
        if (filter === 'created' && ticket.creator.id !== userInfo?.role) {
            // This needs actual userId matching, simplified for now
        }
        if (filter === 'assigned' && !ticket.assignee) {
            return false;
        }

        // Status filtering
        if (statusFilter && ticket.status.code !== statusFilter) {
            return false;
        }

        return true;
    });

    const getStatusBadgeClass = (code: string) => {
        switch (code) {
            case 'OPEN': return styles.statusOpen;
            case 'ASSIGN_TO': return styles.statusAssigned;
            case 'WIP': return styles.statusWip;
            case 'CUSTOMER_ACTION': return styles.statusCustomer;
            case 'CLOSED': return styles.statusClosed;
            default: return '';
        }
    };

    if (loading) {
        return (
            <div className={styles.page}>
                <div className={styles.header}>
                    <h1>🎫 Ticketlarım</h1>
                </div>
                <div className={styles.loading}>
                    {[1, 2, 3].map(i => (
                        <div key={i} className={styles.skeleton} />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <div>
                    <h1>🎫 Ticketlarım</h1>
                    <p>{isConsultant ? 'Size atanan ve oluşturduğunuz ticketlar' : 'Oluşturduğunuz ticketlar'}</p>
                </div>
                <Link href="/tickets/new" className="btn btn-primary">
                    + Yeni Ticket
                </Link>
            </div>

            {/* Filters */}
            <div className={styles.filters}>
                {isConsultant && (
                    <div className={styles.filterGroup}>
                        <button
                            className={`${styles.filterBtn} ${filter === 'all' ? styles.active : ''}`}
                            onClick={() => setFilter('all')}
                        >
                            Tümü
                        </button>
                        <button
                            className={`${styles.filterBtn} ${filter === 'assigned' ? styles.active : ''}`}
                            onClick={() => setFilter('assigned')}
                        >
                            Bana Atanan
                        </button>
                        <button
                            className={`${styles.filterBtn} ${filter === 'created' ? styles.active : ''}`}
                            onClick={() => setFilter('created')}
                        >
                            Oluşturduklarım
                        </button>
                    </div>
                )}

                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="input"
                >
                    <option value="">Tüm Durumlar</option>
                    <option value="OPEN">Open</option>
                    <option value="ASSIGN_TO">Assign To</option>
                    <option value="WIP">WIP</option>
                    <option value="CUSTOMER_ACTION">Customer Action</option>
                    <option value="CLOSED">Closed</option>
                </select>
            </div>

            {/* Stats */}
            <div className={styles.stats}>
                <div className={styles.stat}>
                    <span className={styles.statValue}>{tickets.length}</span>
                    <span className={styles.statLabel}>Toplam</span>
                </div>
                <div className={styles.stat}>
                    <span className={styles.statValue}>
                        {tickets.filter(t => !['CLOSED'].includes(t.status.code)).length}
                    </span>
                    <span className={styles.statLabel}>Açık</span>
                </div>
                <div className={styles.stat}>
                    <span className={styles.statValue}>
                        {tickets.filter(t => t.status.code === 'WIP').length}
                    </span>
                    <span className={styles.statLabel}>İşlemde</span>
                </div>
                <div className={styles.stat}>
                    <span className={styles.statValue}>
                        {tickets.filter(t => t.status.code === 'CUSTOMER_ACTION').length}
                    </span>
                    <span className={styles.statLabel}>Bekliyor</span>
                </div>
            </div>

            {/* Ticket List */}
            {filteredTickets.length === 0 ? (
                <div className={styles.empty}>
                    <span>📭</span>
                    <h3>Henüz ticket yok</h3>
                    <p>Yeni bir ticket oluşturarak başlayın</p>
                    <Link href="/tickets/new" className="btn btn-primary">
                        İlk Ticket'ı Oluştur
                    </Link>
                </div>
            ) : (
                <div className={styles.ticketList}>
                    {filteredTickets.map(ticket => (
                        <Link
                            key={ticket.id}
                            href={`/tickets/${ticket.id}`}
                            className={styles.ticketCard}
                        >
                            <div className={styles.ticketHeader}>
                                <span className={styles.ticketNumber}>{ticket.ticketNumber}</span>
                                <span
                                    className={`${styles.statusBadge} ${getStatusBadgeClass(ticket.status.code)}`}
                                >
                                    {ticket.status.name}
                                </span>
                            </div>

                            <h3 className={styles.ticketTitle}>{ticket.title}</h3>

                            <div className={styles.ticketMeta}>
                                <span className={styles.ticketCategory}>
                                    {ticket.category.icon} {ticket.category.name}
                                </span>
                                <span
                                    className={styles.ticketPriority}
                                    style={{ color: ticket.priority.color }}
                                >
                                    {ticket.priority.name}
                                </span>
                                <span className={styles.ticketType}>
                                    {ticket.ticketType.icon} {ticket.ticketType.name}
                                </span>
                            </div>

                            <div className={styles.ticketFooter}>
                                {ticket.assignee ? (
                                    <span className={styles.assignee}>
                                        👤 {ticket.assignee.name}
                                    </span>
                                ) : (
                                    <span className={styles.unassigned}>Atanmamış</span>
                                )}
                                <span className={styles.time}>{formatRelativeTime(ticket.updatedAt)}</span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
