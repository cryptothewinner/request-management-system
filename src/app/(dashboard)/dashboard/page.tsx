'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import styles from './page.module.css';
import type { TicketWithRelations, UserStats } from '@/types';
import { formatRelativeTime, getRoleDisplayName, getLevelTitle } from '@/lib/utils';

// Interfaces
interface DashboardData {
    stats: UserStats;
    recentTickets: TicketWithRelations[];
    activeQuests: {
        id: string;
        name: string;
        description: string;
        progress: number;
        target: number;
        points: number;
    }[];
    role: string;
}

export default function DashboardPage() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const res = await fetch('/api/dashboard');
                if (res.ok) {
                    const json = await res.json();
                    setData(json);
                }
            } catch (error) {
                console.error('Dashboard fetch error:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, []);

    if (loading) {
        return (
            <div className={styles.loading}>
                <div className={styles.skeleton} style={{ height: '120px' }} />
                <div className={styles.statsGrid}>
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className={styles.skeleton} style={{ height: '100px' }} />
                    ))}
                </div>
            </div>
        );
    }

    if (!data) return <div>Failed to load data</div>;

    const { role, stats, activeQuests } = data;

    return (
        <div className={styles.dashboard}>
            {/* Welcome Section */}
            <section className={styles.welcomeSection}>
                <div className={styles.welcomeContent}>
                    <h1>Hoş Geldiniz! 👋</h1>
                    <p>
                        Rol: <strong>{getRoleDisplayName(role)}</strong>.
                        {role === 'CUSTOMER'
                            ? ' Taleplerinizi buradan yönetebilirsiniz.'
                            : ' İş listeniz aşağıdadır.'}
                    </p>
                </div>
                {role === 'CUSTOMER' && (
                    <Link href="/tickets/new" className="btn btn-primary btn-lg">
                        ➕ Yeni Ticket Oluştur
                    </Link>
                )}
                {role !== 'CUSTOMER' && (
                    <div className="flex gap-2">
                        <Link href="/tickets" className="btn btn-secondary">
                            📋 İş Listesi
                        </Link>
                    </div>
                )}
            </section>

            {/* Role Specific Stats */}
            <section className={styles.statsSection}>
                <div className={styles.statsGrid}>
                    {/* Common Stat: Points */}
                    <div className={`${styles.statCard} ${styles.primary}`}>
                        <div className={styles.statIcon}>🏆</div>
                        <div className={styles.statInfo}>
                            <span className={styles.statValue}>{stats.totalPoints.toLocaleString()}</span>
                            <span className={styles.statLabel}>Puan</span>
                        </div>
                    </div>

                    {/* Role Specific Cards */}
                    {role === 'CUSTOMER' ? (
                        <>
                            <div className={styles.statCard}>
                                <div className={styles.statIcon}>📬</div>
                                <div className={styles.statInfo}>
                                    <span className={styles.statValue}>{stats.ticketsCreated}</span>
                                    <span className={styles.statLabel}>Açık Taleplerim</span>
                                </div>
                            </div>
                            <div className={styles.statCard}>
                                <div className={styles.statIcon}>✅</div>
                                <div className={styles.statInfo}>
                                    <span className={styles.statValue}>{stats.ticketsResolved}</span>
                                    <span className={styles.statLabel}>Çözülen</span>
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className={styles.statCard}>
                                <div className={styles.statIcon}>⚙️</div>
                                <div className={styles.statInfo}>
                                    <span className={styles.statValue}>{stats.ticketsInProgress}</span>
                                    <span className={styles.statLabel}>Üzerimdeki İşler</span>
                                </div>
                            </div>
                            <div className={styles.statCard}>
                                <div className={styles.statIcon}>✅</div>
                                <div className={styles.statInfo}>
                                    <span className={styles.statValue}>{stats.ticketsResolved}</span>
                                    <span className={styles.statLabel}>Tamamladıklarım</span>
                                </div>
                            </div>
                        </>
                    )}

                    <div className={styles.statCard}>
                        <div className={styles.statIcon}>🔥</div>
                        <div className={styles.statInfo}>
                            <span className={styles.statValue}>{stats.streak}</span>
                            <span className={styles.statLabel}>Gün Streak</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Content Grid */}
            <div className={styles.contentGrid}>
                {/* Active Quests */}
                <section className="card">
                    <div className="card-header">
                        <h3 className="card-title">🎯 Aktif Görevler</h3>
                        <Link href="/achievements" className="btn btn-ghost btn-sm">
                            Tümünü Gör →
                        </Link>
                    </div>
                    <div className={styles.questList}>
                        {activeQuests.map(quest => {
                            const progressPercent = Math.round((quest.progress / quest.target) * 100);
                            return (
                                <div key={quest.id} className={styles.questItem}>
                                    <div className={styles.questHeader}>
                                        <span className={styles.questName}>{quest.name}</span>
                                        <span className={styles.questPoints}>+{quest.points}</span>
                                    </div>
                                    <div className={styles.questProgress}>
                                        <div className="progress">
                                            <div className="progress-bar" style={{ width: `${progressPercent}%` }} />
                                        </div>
                                        <span className={styles.questCount}>{quest.progress}/{quest.target}</span>
                                    </div>
                                </div>
                            );
                        })}
                        {activeQuests.length === 0 && (
                            <p className="text-gray-500 text-sm p-4">Aktif görev bulunmuyor.</p>
                        )}
                    </div>
                </section>

                {/* Recent Activity / Tickets */}
                <section className="card">
                    <div className="card-header">
                        <h3 className="card-title">
                            {role === 'CUSTOMER' ? 'Son Talepleriniz' : 'Son Atanan İşler'}
                        </h3>
                        <Link href={role === 'CUSTOMER' ? "/my-tickets" : "/tickets"} className="btn btn-ghost btn-sm">
                            Hepsini Gör →
                        </Link>
                    </div>
                    <div className={styles.ticketList}>
                        {data.recentTickets.map(ticket => (
                            <div key={ticket.id} className={styles.ticketItem}>
                                <div className={styles.ticketIcon}>
                                    {ticket.ticketType?.icon || '🎫'}
                                </div>
                                <div className={styles.ticketContent}>
                                    <div className={styles.ticketTitle}>{ticket.title}</div>
                                    <div className={styles.ticketMeta}>
                                        <span className={styles.ticketId}>#{ticket.ticketNumber}</span>
                                        <span className={styles.ticketPriority} style={{ color: ticket.priority?.color }}>
                                            {ticket.priority?.name}
                                        </span>
                                        <span className="text-gray-400">•</span>
                                        <span>{ticket.status.name}</span>
                                        <span className="text-gray-400">•</span>
                                        <span>{formatRelativeTime(ticket.createdAt)}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                        {data.recentTickets.length === 0 && (
                            <div className="p-4 text-center text-gray-500">
                                Kayıt bulunamadı.
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}
