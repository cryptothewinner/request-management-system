'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import styles from './page.module.css';
import type { TicketWithRelations, Status, Category, Priority, TicketType } from '@/types';
import { formatRelativeTime } from '@/lib/utils';

export default function TicketsPage() {
    const searchParams = useSearchParams();
    const [tickets, setTickets] = useState<TicketWithRelations[]>([]);
    const [loading, setLoading] = useState(true);
    const [metadata, setMetadata] = useState<{
        statuses: Status[];
        categories: Category[];
        priorities: Priority[];
        ticketTypes: TicketType[];
    } | null>(null);

    // Filters
    const [filters, setFilters] = useState({
        search: '',
        statusId: '',
        categoryId: '',
        priorityId: '',
        ticketTypeId: '',
    });

    // Pagination
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        // Load metadata
        const fetchMetadata = async () => {
            try {
                const [metaRes, catRes] = await Promise.all([
                    fetch('/api/metadata'),
                    fetch('/api/categories'),
                ]);
                const metaData = await metaRes.json();
                const catData = await catRes.json();
                setMetadata({
                    ...metaData,
                    categories: catData.categories || [],
                });
            } catch (error) {
                console.error('Error loading metadata:', error);
            }
        };
        fetchMetadata();
    }, []);

    useEffect(() => {
        const fetchTickets = async () => {
            setLoading(true);
            try {
                const params = new URLSearchParams();
                params.set('page', String(page));
                if (filters.search) params.set('search', filters.search);
                if (filters.statusId) params.set('statusId', filters.statusId);
                if (filters.categoryId) params.set('categoryId', filters.categoryId);
                if (filters.priorityId) params.set('priorityId', filters.priorityId);
                if (filters.ticketTypeId) params.set('ticketTypeId', filters.ticketTypeId);

                const res = await fetch(`/api/tickets?${params.toString()}`);
                const data = await res.json();

                setTickets(data.items || []);
                setTotalPages(data.totalPages || 1);
                setTotal(data.total || 0);
            } catch (error) {
                console.error('Error loading tickets:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchTickets();
    }, [page, filters]);

    const handleFilterChange = (key: string, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }));
        setPage(1);
    };

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <div>
                    <h1>Tüm Ticketlar</h1>
                    <p className={styles.subtitle}>{total} ticket bulundu</p>
                </div>
                <Link href="/tickets/new" className="btn btn-primary">
                    ➕ Yeni Ticket
                </Link>
            </div>

            {/* Filters */}
            <div className={styles.filtersContainer}>
                <div className={styles.searchBox}>
                    <span>🔍</span>
                    <input
                        type="text"
                        placeholder="Ticket ara..."
                        value={filters.search}
                        onChange={(e) => handleFilterChange('search', e.target.value)}
                    />
                </div>

                <div className={styles.filterGroup}>
                    <div className={styles.filterItem}>
                        <label>Durum</label>
                        <select
                            value={filters.statusId}
                            onChange={(e) => handleFilterChange('statusId', e.target.value)}
                            className={styles.selectInput}
                        >
                            <option value="">Tümü</option>
                            {metadata?.statuses.map(status => (
                                <option key={status.id} value={status.id}>{status.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className={styles.filterItem}>
                        <label>Kategori</label>
                        <select
                            value={filters.categoryId}
                            onChange={(e) => handleFilterChange('categoryId', e.target.value)}
                            className={styles.selectInput}
                        >
                            <option value="">Tümü</option>
                            {metadata?.categories.map(cat => (
                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className={styles.filterItem}>
                        <label>Öncelik</label>
                        <select
                            value={filters.priorityId}
                            onChange={(e) => handleFilterChange('priorityId', e.target.value)}
                            className={styles.selectInput}
                        >
                            <option value="">Tümü</option>
                            {metadata?.priorities.map(priority => (
                                <option key={priority.id} value={priority.id}>{priority.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className={styles.filterItem}>
                        <label>Tip</label>
                        <select
                            value={filters.ticketTypeId}
                            onChange={(e) => handleFilterChange('ticketTypeId', e.target.value)}
                            className={styles.selectInput}
                        >
                            <option value="">Tümü</option>
                            {metadata?.ticketTypes.map(type => (
                                <option key={type.id} value={type.id}>{type.name}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Ticket List */}
            {loading ? (
                <div className={styles.loading}>
                    {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className={styles.skeleton} />
                    ))}
                </div>
            ) : tickets.length === 0 ? (
                <div className={styles.empty}>
                    <span>📋</span>
                    <h3>Ticket bulunamadı</h3>
                    <p>Yeni bir ticket oluşturarak başlayın</p>
                    <Link href="/tickets/new" className="btn btn-primary">
                        ➕ Yeni Ticket Oluştur
                    </Link>
                </div>
            ) : (
                <div className={styles.ticketList}>
                    {tickets.map((ticket: any) => (
                        <Link
                            key={ticket.id}
                            href={`/tickets/${ticket.id}`}
                            className={styles.ticketCard}
                        >
                            <div className={styles.ticketHeader}>
                                <span className={styles.ticketNumber}>{ticket.ticketNumber}</span>
                                <span
                                    className={styles.statusBadge}
                                    style={{ backgroundColor: ticket.status?.color || '#6b7280' }}
                                >
                                    {ticket.status?.name || 'Unknown'}
                                </span>
                            </div>

                            <h3 className={styles.ticketTitle}>{ticket.title}</h3>

                            <p className={styles.ticketDesc}>
                                {(ticket.description || '').length > 120
                                    ? ticket.description.substring(0, 120) + '...'
                                    : ticket.description}
                            </p>

                            <div className={styles.ticketMeta}>
                                <div className={styles.ticketTags}>
                                    <span
                                        className={styles.tag}
                                        style={{ backgroundColor: `${ticket.ticketType?.color || '#3b82f6'}20`, color: ticket.ticketType?.color || '#3b82f6' }}
                                    >
                                        {ticket.ticketType?.icon || '📋'} {ticket.ticketType?.name || 'Ticket'}
                                    </span>
                                    <span
                                        className={styles.tag}
                                        style={{ backgroundColor: `${ticket.priority?.color || '#6b7280'}20`, color: ticket.priority?.color || '#6b7280' }}
                                    >
                                        {ticket.priority?.name || 'Normal'}
                                    </span>
                                    <span className={styles.tag}>
                                        {ticket.category?.icon || '📁'} {ticket.category?.name || 'Genel'}
                                    </span>
                                </div>

                                {/* New: Assignments & Comments Indicators */}
                                <div className={styles.ticketIndicators}>
                                    {ticket.assignments && ticket.assignments.length > 0 && (
                                        <span className={styles.indicator} title="Danışman Atamaları">
                                            👥 {ticket.assignments.length}
                                        </span>
                                    )}
                                    {ticket.comments && ticket.comments.length > 0 && (
                                        <span className={styles.indicator} title="Yorumlar">
                                            💬 {ticket.comments.length}
                                        </span>
                                    )}
                                </div>

                                <div className={styles.ticketInfo}>
                                    <span className={styles.creator}>
                                        👤 {ticket.creator?.name || 'Bilinmiyor'}
                                    </span>
                                    <span className={styles.date}>
                                        {formatRelativeTime(ticket.createdAt)}
                                    </span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
                <div className={styles.pagination}>
                    <button
                        className="btn btn-secondary"
                        disabled={page <= 1}
                        onClick={() => setPage(p => p - 1)}
                    >
                        ← Önceki
                    </button>
                    <span className={styles.pageInfo}>
                        Sayfa {page} / {totalPages}
                    </span>
                    <button
                        className="btn btn-secondary"
                        disabled={page >= totalPages}
                        onClick={() => setPage(p => p + 1)}
                    >
                        Sonraki →
                    </button>
                </div>
            )}
        </div>
    );
}
