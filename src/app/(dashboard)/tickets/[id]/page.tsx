'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';
import type { TicketWithRelations, Status, Category } from '@/types';
import { formatRelativeTime, getRoleDisplayName, formatDate } from '@/lib/utils';
import { STATUS_TRANSITIONS, ROLE_PERMISSIONS } from '@/lib/config/statusTransitions';
import { getSLAStatusLabel } from '@/lib/config/slaConfig';
import { formatDistanceToNow, format } from 'date-fns';
import { tr } from 'date-fns/locale';

interface Comment {
    id: string;
    content: string;
    attachmentData?: string;
    isInternal: boolean;
    createdAt: string;
    author: {
        id: string;
        name: string;
        avatar?: string;
        role: string;
    };
}

interface HistoryEntry {
    id: string;
    action: string;
    description: string;
    user: string;
    role?: string;
    timestamp: string;
}

interface CurrentUser {
    id: string;
    role: string;
}

interface Consultant {
    id: string;
    name: string;
    role: string;
    level: number;
    activeTickets: number;
}

interface Assignment {
    id: string;
    assignee: { id: string; name: string; avatar?: string; role: string; level: number };
    category: { id: string; name: string; color: string; icon?: string };
    effortHours: number;
    effortMinutes: number;
    effortNote?: string;
    status: string;
    pointsAwarded: number;
    assignedAt: string;
    completedAt?: string;
    supportTeam?: { id: string; name: string };
}

interface SupportTeam {
    id: string;
    name: string;
    categoryId: string;
}

type SLAInfo =
    | {
        type: 'ADVANCED';
        calendar: string;
        response: { target: Date; status: { text: string; color: string } };
        resolution: { target: Date; status: { text: string; color: string } };
        waitCustomer: number;
        waitSupport: number;
    }
    | {
        type: 'BASIC';
        remaining: string;
        status: string;
    };

// Helper to map status codes to display text
const getStatusDisplayText = (code: string): string => {
    const map: Record<string, string> = {
        'ASSIGN_TO': 'Atandı',
        'PENDING': 'Atanmayı Bekliyor',
        'E0001': 'Açık',
        'E0002': 'İşlemde',
        'E0003': 'Müşteri Aksiyonu',
        'E0004': 'Çözüldü',
        'E0005': 'Kapatıldı',
        'WIP': 'İşlemde',
        'OPEN': 'Açık',
        'CLOSED': 'Kapatıldı'
    };
    return map[code] || code;
};

export default function TicketDetailPage() {
    const params = useParams();
    const router = useRouter();
    const ticketId = params.id as string;

    // State
    const [ticket, setTicket] = useState<TicketWithRelations | null>(null);
    const [comments, setComments] = useState<Comment[]>([]);
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [statuses, setStatuses] = useState<Status[]>([]);
    const [priorities, setPriorities] = useState<{ id: string, name: string }[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [supportTeams, setSupportTeams] = useState<SupportTeam[]>([]);
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
    const [loading, setLoading] = useState(true);

    // UI State
    const [activeTab, setActiveTab] = useState<'comments' | 'assignments' | 'attachments' | 'details'>('comments');
    const [isEditing, setIsEditing] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [newComment, setNewComment] = useState('');

    // Popup State


    // Edit Form State
    const [editFormData, setEditFormData] = useState({
        title: '',
        description: '',
        statusId: '',
        priorityId: '',
        impactUser: '',
        impactCustomer: '',
        system: '',
        refNo: ''
    });

    // Assignment Modal State
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [assignForm, setAssignForm] = useState({
        consultantId: '',
        categoryId: '',
        supportTeamId: ''
    });
    const [consultants, setConsultants] = useState<Consultant[]>([]);
    const [deletedAssignments, setDeletedAssignments] = useState<string[]>([]);
    const [pendingComments, setPendingComments] = useState<Comment[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [ticketRes, metaRes, meRes] = await Promise.all([
                    fetch(`/api/tickets/${ticketId}`),
                    fetch('/api/metadata'),
                    fetch('/api/auth/me'),
                ]);

                if (!ticketRes.ok) {
                    router.push('/tickets');
                    return;
                }

                const ticketData = await ticketRes.json();
                const metaData = await metaRes.json();
                const meData = await meRes.json();

                setTicket(ticketData.ticket);
                setComments(ticketData.ticket.comments || []);
                setHistory(ticketData.ticket.history || []);
                setAssignments(ticketData.ticket.assignments || []);

                setStatuses(metaData.statuses || []);
                setPriorities(metaData.priorities || []);
                setCategories(metaData.categories || []);
                setSupportTeams(metaData.supportTeams || []);

                setCurrentUser(meData.user || { role: 'CUSTOMER' });

                // Init Form Data
                setEditFormData({
                    title: ticketData.ticket.title,
                    description: ticketData.ticket.description,
                    statusId: ticketData.ticket.status.id,
                    priorityId: ticketData.ticket.priority.id,
                    impactUser: ticketData.ticket.impactUser || '',
                    impactCustomer: ticketData.ticket.impactCustomer || '',
                    system: ticketData.ticket.system || '',
                    refNo: ticketData.ticket.refNo || ''
                });



            } catch (error) {
                console.error('Error loading ticket:', error);
            } finally {
                setLoading(false);
            }
        };

        const fetchConsultants = async () => {
            try {
                const res = await fetch('/api/users/consultants');
                if (res.ok) {
                    const data = await res.json();
                    setConsultants(data.consultants || []);
                }
            } catch (error) {
                console.error('Error loading consultants:', error);
            }
        };

        fetchData();
        fetchConsultants();
    }, [ticketId, router]);

    // Permissions
    const canEdit = useMemo(() => {
        if (!currentUser) return false;
        const role = currentUser.role as keyof typeof ROLE_PERMISSIONS;
        const perms = ROLE_PERMISSIONS[role];
        return perms?.canEditTicket || false;
    }, [currentUser]);

    const canChangeStatus = useMemo(() => {
        if (!currentUser) return false;
        const role = currentUser.role as keyof typeof ROLE_PERMISSIONS;
        return ROLE_PERMISSIONS[role]?.canEditStatus || false;
    }, [currentUser]);



    const canAssign = useMemo(() => {
        if (!currentUser) return false;
        return ['SERVICE_DESK', 'ADMIN'].includes(currentUser.role);
    }, [currentUser]);

    const availableStatuses = useMemo(() => {
        if (!ticket || !currentUser) return [];
        const currentStatus = ticket.status.code;
        const allowedCodes = STATUS_TRANSITIONS[currentStatus] || [];
        const visibleCodes = [...allowedCodes, currentStatus];
        return statuses.filter(s => visibleCodes.includes(s.code));
    }, [ticket, currentUser, statuses]);



    const filteredAssignSupportTeams = useMemo(() => {
        if (!assignForm.categoryId) return [];
        return supportTeams.filter(t => t.categoryId === assignForm.categoryId);
    }, [supportTeams, assignForm.categoryId]);

    // SLA Calculation
    const slaInfo = useMemo<SLAInfo | null>(() => {
        if (!ticket) return null;

        // Advanced SLA
        if (ticket.sla) {
            const isResolved = ['E0004', 'E0005'].includes(ticket.status.code);
            const responseStatus = getSLAStatusLabel(ticket.sla.responseTargetDate, isResolved);
            const resolutionStatus = getSLAStatusLabel(ticket.sla.resolutionTargetDate, isResolved);

            return {
                type: 'ADVANCED',
                response: {
                    target: new Date(ticket.sla.responseTargetDate),
                    status: responseStatus
                },
                resolution: {
                    target: new Date(ticket.sla.resolutionTargetDate),
                    status: resolutionStatus
                },
                waitCustomer: ticket.sla.timeWaitingOnCustomer,
                waitSupport: ticket.sla.timeWaitingOnSupport,
                calendar: ticket.sla.calendarId === 'CAL_247' ? '7/24' : 'Hafta İçi 09-18'
            };
        }

        // Basic Fallback
        if (ticket.slaDueDate) {
            // Mock basic status
            const due = new Date(ticket.slaDueDate);
            const now = new Date();
            const isExpired = now > due;
            return {
                type: 'BASIC',
                remaining: formatDistanceToNow(due, { addSuffix: true, locale: tr }),
                status: isExpired ? 'BREACHED' : 'SAFE'
            };
        }
        return null;
    }, [ticket]);

    // Actions
    const handleSave = async () => {
        setSubmitting(true);
        try {
            const updates: any = {};
            if (editFormData.title !== ticket?.title) updates.title = editFormData.title;
            if (editFormData.description !== ticket?.description) updates.description = editFormData.description;
            if (editFormData.statusId !== ticket?.status.id) updates.statusId = editFormData.statusId;
            if (editFormData.priorityId !== ticket?.priority?.id) updates.priorityId = editFormData.priorityId;

            // New Fields
            if (editFormData.impactUser !== ticket?.impactUser) updates.impactUser = editFormData.impactUser;
            if (editFormData.impactCustomer !== ticket?.impactCustomer) updates.impactCustomer = editFormData.impactCustomer;
            if (editFormData.system !== ticket?.system) updates.system = editFormData.system;
            if (editFormData.refNo !== ticket?.refNo) updates.refNo = editFormData.refNo;

            // Include deleted assignments
            if (deletedAssignments.length > 0) {
                updates.deletedAssignments = deletedAssignments;
            }

            const res = await fetch(`/api/tickets/${ticketId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updates)
            });

            if (res.ok) {
                // Persist pending comments
                for (const pc of pendingComments) {
                    await fetch(`/api/tickets/${ticketId}/comments`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ content: pc.content }),
                    });
                }

                const updatedRes = await fetch(`/api/tickets/${ticketId}`);
                const updatedData = await updatedRes.json();
                setTicket(updatedData.ticket);
                setAssignments(updatedData.ticket.assignments || []);
                setComments(updatedData.ticket.comments || []);
                setHistory(updatedData.ticket.history || []);
                setIsEditing(false);
                setDeletedAssignments([]);
                setPendingComments([]);
            } else {
                alert('Güncelleme başarısız!');
            }
        } catch (e) {
            console.error('Save failed', e);
        } finally {
            setSubmitting(false);
        }
    };



    const handleDownload = (base64: string, filename: string) => {
        if (!base64) {
            alert('Dosya içeriği bulunamadı.');
            return;
        }
        const link = document.createElement('a');
        link.href = `data:application/octet-stream;base64,${base64}`;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleAddComment = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        // Create a local pending comment
        const localComment: Comment = {
            id: `pending-${Date.now()}`,
            content: newComment,
            isInternal: false,
            createdAt: new Date().toISOString(),
            author: {
                id: currentUser?.id || 'unknown',
                name: 'Ben', // Will be replaced by actual user on refresh
                role: currentUser?.role || 'CUSTOMER'
            }
        };

        // Add to pending and display list
        setPendingComments(prev => [...prev, localComment]);
        setComments(prev => [...prev, localComment]);
        setNewComment('');
    };

    const handleAssign = async () => {
        if (!assignForm.consultantId) return;
        setSubmitting(true);
        try {
            const res = await fetch(`/api/tickets/${ticketId}/assignments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    assigneeId: assignForm.consultantId,
                    categoryId: assignForm.categoryId,
                    supportTeamId: assignForm.supportTeamId
                })
            });

            if (res.ok) {
                // Refresh ticket to get new status and assignments
                const updatedRes = await fetch(`/api/tickets/${ticketId}`);
                const updatedData = await updatedRes.json();
                setTicket(updatedData.ticket);
                setAssignments(updatedData.ticket.assignments || []);
                setHistory(updatedData.ticket.history || []);

                // Update edit form data with new status (e.g. 'ASSIGN_TO'/'E0002')
                // This prevents reverting to old status if user clicks Edit -> Save
                setEditFormData(prev => ({
                    ...prev,
                    statusId: updatedData.ticket.status.id
                }));

                setShowAssignModal(false);
                setAssignForm({ consultantId: '', categoryId: '', supportTeamId: '' });
            } else {
                alert('Atama başarısız oldu.');
            }
        } catch (error) {
            console.error('Assignment error:', error);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteAssignment = (assigneeId: string) => {
        // Deferred deletion: only update local state, persist on Save
        setDeletedAssignments(prev => [...prev, assigneeId]);
        setAssignments(prev => prev.filter(a => a.assignee.id !== assigneeId));
    };

    if (loading) return <div className={styles.loading}>Yükleniyor...</div>;
    if (!ticket) return <div className={styles.error}>Ticket bulunamadı.</div>;

    return (
        <div className={styles.container}>
            {/* Header */}
            <div className={styles.header}>
                <div className={styles.headerLeft}>
                    <button onClick={() => router.back()} className={styles.backBtn}>←</button>
                    <div>
                        <h1 className={styles.ticketId}>{ticket.ticketNumber}</h1>
                        <div className={styles.ticketSubHeader}>
                            <span className={styles.ticketType}>{ticket.ticketType?.name}</span>
                            <span className={styles.dot}>•</span>
                            <span className={styles.customerName}>{ticket.customer?.name}</span>
                        </div>
                    </div>
                </div>
                <div className={styles.headerRight}>

                    {canAssign && (
                        <button
                            className={styles.assignBtn}
                            onClick={() => {
                                setAssignForm({
                                    consultantId: '',
                                    categoryId: ticket.category?.id || '',
                                    supportTeamId: ticket.supportTeam?.id || '' // Assuming supportTeam is mapped to cat1_id
                                });
                                setShowAssignModal(true);
                            }}
                        >
                            👤 Atama Yap
                        </button>
                    )}
                    {canEdit && !isEditing && (
                        <button className={styles.editBtn} onClick={() => setIsEditing(true)}>Düzenle</button>
                    )}
                    {isEditing && (
                        <>
                            <button className={styles.cancelBtn} onClick={() => setIsEditing(false)}>Vazgeç</button>
                            <button className={styles.saveBtn} onClick={handleSave} disabled={submitting}>
                                {submitting ? 'Kaydediliyor...' : 'Kaydet'}
                            </button>
                        </>
                    )}
                </div>
            </div>

            <div className={styles.grid}>
                {/* Sol Kolon: Detaylar */}
                <div className={styles.mainColumn}>
                    {/* Top Info Card */}
                    {/* Temel Bilgiler */}
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <h3>Temel Bilgiler</h3>
                        </div>
                        <div className={styles.infoGrid}>
                            <div className={styles.infoGroup}>
                                <label className={styles.label}>Durum</label>
                                {isEditing && canChangeStatus ? (
                                    <select
                                        value={editFormData.statusId}
                                        onChange={e => setEditFormData({ ...editFormData, statusId: e.target.value })}
                                        className={styles.select}
                                    >
                                        {availableStatuses.map(s => (
                                            <option key={s.id} value={s.id}>{s.name}</option>
                                        ))}
                                    </select>
                                ) : (
                                    <span className={`${styles.statusBadge} ${styles['status' + ticket.status.code]}`}>
                                        {ticket.status.name}
                                    </span>
                                )}
                            </div>

                            <div className={styles.infoGroup}>
                                <label className={styles.label}>Öncelik</label>
                                {isEditing ? (
                                    <select
                                        value={editFormData.priorityId}
                                        onChange={e => setEditFormData({ ...editFormData, priorityId: e.target.value })}
                                        className={styles.select}
                                    >
                                        {priorities.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                ) : (
                                    <span className={`${styles.statusBadge} ${styles['priority' + ticket.priority?.id]}`}>
                                        {ticket.priority?.name}
                                    </span>
                                )}
                            </div>

                            {/* SLA Timer */}
                            {slaInfo && slaInfo.type === 'BASIC' && (
                                <div className={styles.infoGroup}>
                                    <label className={styles.label}>SLA</label>
                                    <span className={styles.value} style={{
                                        color: slaInfo.status === 'SAFE' ? '#10b981' : '#ef4444'
                                    }}>
                                        ⏱️ {slaInfo.remaining}
                                    </span>
                                </div>
                            )}

                            <div className={styles.infoGroup}>
                                <label className={styles.label}>Kategori</label>
                                <span className={styles.value}>{ticket.category?.name}</span>
                            </div>

                            <div className={styles.infoGroup}>
                                <label className={styles.label}>Çağrı Nedeni</label>
                                <span className={styles.value}>{ticket.callReason?.name || '-'}</span>
                            </div>

                            <div className={styles.infoGroup}>
                                <label className={styles.label}>Oluşturan</label>
                                <span className={styles.value}>{ticket.creator?.name}</span>
                            </div>

                            <div className={styles.infoGroup}>
                                <label className={styles.label}>Oluşturma Tarihi</label>
                                <span className={styles.value}>{formatDate(ticket.createdAt.toString())}</span>
                            </div>
                        </div>
                    </div>

                    {/* Etki Analizi */}
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <h3>📊 Etki Analizi</h3>
                        </div>
                        <div className={styles.infoGrid}>
                            <div className={styles.infoGroup}>
                                <label className={styles.label}>Etkilenen Kullanıcı Sayısı</label>
                                <span className={styles.value}>{ticket.impactUser || 'Seçiniz'}</span>
                            </div>

                            <div className={styles.infoGroup}>
                                <label className={styles.label}>Etkilenen Müşteri Sayısı</label>
                                <span className={styles.value}>{ticket.impactCustomer || 'Seçiniz'}</span>
                            </div>
                        </div>
                    </div>

                    {/* Ek Bilgiler */}
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <h3>🔒 Ek Bilgiler</h3>
                        </div>
                        <div className={styles.infoGrid}>
                            <div className={styles.infoGroup}>
                                <label className={styles.label}>Sistem</label>
                                <span className={styles.value}>{ticket.system || '-'}</span>
                            </div>

                            <div className={styles.infoGroup}>
                                <label className={styles.label}>Harici Referans No</label>
                                <span className={styles.value}>{ticket.refNo || '-'}</span>
                            </div>
                        </div>
                    </div>

                    {/* Title & Description */}
                    <div className={styles.card}>
                        <div className={styles.infoGroup} style={{ marginBottom: '1.5rem' }}>
                            <label className={styles.label}>Konu</label>
                            <p className={styles.valueText}>{ticket.title}</p>
                        </div>

                        <div className={styles.infoGroup}>
                            <label className={styles.label}>Açıklama</label>
                            <p className={styles.valueText}>{ticket.description}</p>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className={styles.tabsContainer}>
                        <div className={styles.tabsHeader}>
                            <button className={`${styles.tabBtn} ${activeTab === 'comments' ? styles.active : ''}`} onClick={() => setActiveTab('comments')}>Mesaj Geçmişi ({comments.length + 1})</button>
                            <button className={`${styles.tabBtn} ${activeTab === 'assignments' ? styles.active : ''}`} onClick={() => setActiveTab('assignments')}>Atamalar ({assignments.length})</button>
                            <button className={`${styles.tabBtn} ${activeTab === 'attachments' ? styles.active : ''}`} onClick={() => setActiveTab('attachments')}>Ekler</button>
                            <button className={`${styles.tabBtn} ${activeTab === 'details' ? styles.active : ''}`} onClick={() => setActiveTab('details')}>Geçmiş İşlemler</button>
                        </div>

                        <div className={styles.tabContent}>
                            {/* MESAJ GEÇMİŞİ (YORUMLAR) */}
                            {activeTab === 'comments' && (
                                <div className={styles.commentsContainer}>
                                    <div className={styles.msgList}>
                                        {/* Initial Ticket Description as First Message */}
                                        <div className={styles.message} style={{ borderLeft: '3px solid #3b82f6' }}>
                                            <div className={styles.msgHeader}>
                                                <span className={styles.msgAuthor}>{ticket.creator?.name || 'Müşteri'} ({getRoleDisplayName(ticket.creator?.role || 'CUSTOMER')})</span>
                                                <span className={styles.msgTime}>{formatRelativeTime(ticket.createdAt?.toString() || new Date().toISOString())}</span>
                                            </div>
                                            <div className={styles.msgBody}>
                                                <strong style={{ display: 'block', marginBottom: '0.5rem' }}>{ticket.title}</strong>
                                                {ticket.description || '(Açıklama yok)'}
                                            </div>
                                        </div>
                                        {/* Subsequent Comments */}
                                        {comments.map((c) => (
                                            <div key={c.id} className={styles.message}>
                                                <div className={styles.msgHeader}>
                                                    <span className={styles.msgAuthor}>{c.author.name} ({getRoleDisplayName(c.author.role)})</span>
                                                    <span className={styles.msgTime}>{formatRelativeTime(c.createdAt)}</span>
                                                </div>
                                                <div className={styles.msgBody}>
                                                    {c.content}
                                                    {c.attachmentData && (
                                                        <div className={styles.attachment}>
                                                            <button
                                                                onClick={() => handleDownload(c.attachmentData!, c.content)}
                                                                className={styles.downloadBtn}
                                                            >
                                                                📎 İndir
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    {isEditing && (
                                        <div className={styles.msgInput}>
                                            <textarea
                                                value={newComment}
                                                onChange={e => setNewComment(e.target.value)}
                                                placeholder="Mesaj yaz..."
                                                className={styles.textarea}
                                            />
                                            <button onClick={handleAddComment} className={styles.sendBtn} disabled={!newComment.trim()}>Gönder</button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ATAMALAR - TABLO GÖRÜNÜMÜ */}
                            {activeTab === 'assignments' && (
                                <div className={styles.tableContainer}>
                                    <table className={styles.table}>
                                        <thead>
                                            <tr>
                                                <th>Danışman</th>
                                                <th>Kategori</th>
                                                <th>Destek Ekibi</th>
                                                <th>Durum</th>
                                                <th>Atanma Tarihi</th>
                                                {canAssign && isEditing && <th>İşlem</th>}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {assignments.map(a => (
                                                <tr key={a.id}>
                                                    <td>{a.assignee.name}</td>
                                                    <td>{a.category?.name || ticket.category?.name || '-'}</td>
                                                    <td>{a.supportTeam?.name || ticket.supportTeam?.name || '-'}</td>
                                                    <td>
                                                        <span className={`${styles.statusBadge} ${styles[a.status]}`}>
                                                            {getStatusDisplayText(a.status)}
                                                        </span>
                                                    </td>
                                                    <td>{formatDate(a.assignedAt)}</td>
                                                    {canAssign && isEditing && (
                                                        <td>
                                                            {a.assignee.role !== 'TEAM' && (
                                                                <button
                                                                    className={styles.deleteBtn}
                                                                    onClick={() => handleDeleteAssignment(a.assignee.id)}
                                                                    title="Atamayı Kaldır"
                                                                >
                                                                    🗑️
                                                                </button>
                                                            )}
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                            {assignments.length === 0 && (
                                                <tr>
                                                    <td colSpan={5} style={{ textAlign: 'center', padding: '2rem' }}>Atama bulunamadı</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {/* EKLER (Attachments) */}
                            {activeTab === 'attachments' && (
                                <div className={styles.tableContainer}>
                                    <table className={styles.table}>
                                        <thead>
                                            <tr>
                                                <th>Dosya Adı</th>
                                                <th>Tarih</th>
                                                <th>İşlem</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {comments.filter(c => c.attachmentData).map((c) => (
                                                <tr key={c.id}>
                                                    <td>{c.content}</td>
                                                    <td>{formatRelativeTime(c.createdAt)}</td>
                                                    <td>
                                                        <button
                                                            onClick={() => handleDownload(c.attachmentData!, c.content)}
                                                            className={styles.downloadBtn}
                                                        >
                                                            📂 İndir
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                            {comments.filter(c => c.attachmentData).length === 0 && (
                                                <tr>
                                                    <td colSpan={3} style={{ textAlign: 'center', padding: '2rem' }}>Ek dosya bulunamadı</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {/* GEÇMİŞ İŞLEMLER (History) */}
                            {activeTab === 'details' && (
                                <div className={styles.tableContainer}>
                                    <table className={styles.table}>
                                        <thead>
                                            <tr>
                                                <th>İşlem</th>
                                                <th>Açıklama</th>
                                                <th>Rol</th>
                                                <th>Kullanıcı</th>
                                                <th>Tarih</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {history.map((h) => (
                                                <tr key={h.id}>
                                                    <td>
                                                        {h.action === 'CREATED' && '🆕 Oluşturuldu'}
                                                        {h.action === 'STATUS_CHANGE' && '🔄 Durum Değişikliği'}
                                                        {h.action === 'FIELD_UPDATE' && '✏️ Alan Güncelleme'}
                                                        {h.action === 'ASSIGNMENT_ADDED' && '👤 Atama'}
                                                        {h.action === 'ASSIGNMENT_REMOVED' && '❌ Atama Kaldırıldı'}
                                                        {h.action === 'COMMENT_ADDED' && '💬 Yorum'}
                                                    </td>
                                                    <td>{h.description}</td>
                                                    <td><span className={styles.userRoleBadge}>{getRoleDisplayName(h.role || 'SYSTEM')}</span></td>
                                                    <td>{h.user}</td>
                                                    <td>{formatDate(h.timestamp)}</td>
                                                </tr>
                                            ))}
                                            {history.length === 0 && (
                                                <tr>
                                                    <td colSpan={4} style={{ textAlign: 'center', padding: '2rem' }}>Geçmiş işlem bulunamadı</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ADVANCED SLA CARD (Moved to Bottom) */}
                    {slaInfo && slaInfo.type === 'ADVANCED' && ticket?.sla && (
                        <div className={styles.card}>
                            <div className={styles.cardHeader}>
                                <h3>SLA Detayları</h3>
                                <span className={styles.calendarBadge}>{slaInfo.calendar}</span>
                            </div>

                            <div className={styles.slaGrid}>
                                {/* Response Target */}
                                <div className={styles.slaItem}>
                                    <span className={styles.slaLabel}>Hedef İlk Müdahale</span>
                                    <span className={styles.slaValue} style={{ color: slaInfo.response.status.color }}>
                                        {format(slaInfo.response.target, 'dd.MM HH:mm')}
                                    </span>
                                    <span className={styles.slaSub}>{slaInfo.response.status.text}</span>
                                </div>

                                {/* Resolution Target */}
                                <div className={styles.slaItem}>
                                    <span className={styles.slaLabel}>Hedef Çözüm</span>
                                    <span className={styles.slaValue} style={{ color: slaInfo.resolution.status.color }}>
                                        {format(slaInfo.resolution.target, 'dd.MM HH:mm')}
                                    </span>
                                    <span className={styles.slaSub}>{slaInfo.resolution.status.text}</span>
                                </div>

                                {/* Timers */}
                                <div className={styles.slaItem}>
                                    <span className={styles.slaLabel}>Çalışanda Bekleyen</span>
                                    <span className={styles.slaValueRaw}>{slaInfo.waitSupport} dk</span>
                                </div>

                                <div className={styles.slaItem}>
                                    <span className={styles.slaLabel}>Müşteride Bekleyen</span>
                                    <span className={styles.slaValueRaw}>{slaInfo.waitCustomer} dk</span>
                                </div>
                            </div>

                            {/* Dates Timeline */}
                            <div className={styles.timeline}>
                                <div className={`${styles.timelineItem} ${ticket.sla.firstResponseAt ? styles.completed : ''}`}>
                                    <div className={styles.dot}></div>
                                    <span className={styles.tLabel}>Müdahale</span>
                                    <span className={styles.tDate}>
                                        {ticket.sla.firstResponseAt ? format(new Date(ticket.sla.firstResponseAt), 'dd.MM HH:mm') : '-'}
                                    </span>
                                </div>
                                <div className={`${styles.timelineItem} ${ticket.sla.resolutionProposedAt ? styles.completed : ''}`}>
                                    <div className={styles.dot}></div>
                                    <span className={styles.tLabel}>Çözüm</span>
                                    <span className={styles.tDate}>
                                        {ticket.sla.resolutionProposedAt ? format(new Date(ticket.sla.resolutionProposedAt), 'dd.MM HH:mm') : '-'}
                                    </span>
                                </div>
                                <div className={`${styles.timelineItem} ${ticket.sla.closedAt ? styles.completed : ''}`}>
                                    <div className={styles.dot}></div>
                                    <span className={styles.tLabel}>Kapanış</span>
                                    <span className={styles.tDate}>
                                        {ticket.sla.closedAt ? format(new Date(ticket.sla.closedAt), 'dd.MM HH:mm') : '-'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                </div>



                {/* ASSIGNMENT MODAL */}
                {
                    showAssignModal && (
                        <div className={styles.modalOverlay}>
                            <div className={styles.modal}>
                                <h3 className={styles.modalTitle}>Danışman Atama</h3>

                                <div className={styles.grid2}>
                                    <div className={styles.formGroup}>
                                        <label className={styles.label}>Kategori</label>
                                        <select
                                            className={styles.select}
                                            value={assignForm.categoryId}
                                            onChange={(e) => setAssignForm({ ...assignForm, categoryId: e.target.value, supportTeamId: '', consultantId: '' })}
                                        >
                                            <option value="">Seçiniz</option>
                                            {categories.map(c => (
                                                <option key={c.id} value={c.id}>{c.name}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className={styles.formGroup}>
                                        <label className={styles.label}>Destek Ekibi</label>
                                        <select
                                            className={styles.select}
                                            value={assignForm.supportTeamId}
                                            onChange={(e) => setAssignForm({ ...assignForm, supportTeamId: e.target.value })}
                                            disabled={!assignForm.categoryId}
                                        >
                                            <option value="">Seçiniz</option>
                                            {filteredAssignSupportTeams.map(t => (
                                                <option key={t.id} value={t.id}>{t.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className={styles.formGroup}>
                                    <label className={styles.label}>Danışman Seçimi</label>
                                    <select
                                        className={styles.select}
                                        value={assignForm.consultantId}
                                        onChange={(e) => setAssignForm({ ...assignForm, consultantId: e.target.value })}
                                        disabled={!assignForm.supportTeamId}
                                    >
                                        <option value="">Seçiniz</option>
                                        {consultants.map(c => (
                                            <option key={c.id} value={c.id}>
                                                {c.name} (Seviye {c.level}) - {c.activeTickets} Aktif Ticket
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className={styles.modalActions}>
                                    <button className={styles.modalBtnSecondary} onClick={() => setShowAssignModal(false)}>İptal</button>
                                    <button
                                        className={styles.modalBtnPrimary}
                                        onClick={handleAssign}
                                        disabled={submitting || !assignForm.consultantId}
                                    >
                                        {submitting ? 'Atanıyor...' : 'Ata ve Kaydet'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )
                }
            </div >
        </div >
    );
}
