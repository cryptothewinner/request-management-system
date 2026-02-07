'use client';

import { useEffect, useState } from 'react';
import styles from './page.module.css';
import { getRoleDisplayName, getLevelTitle, calculateLevelProgress } from '@/lib/utils';

interface UserProfile {
    id: string;
    email: string;
    name: string;
    avatar?: string;
    role: string;
    totalPoints: number;
    level: number;
    streak: number;
    lastLoginAt?: string;
    createdAt: string;
    resolvedTickets: number;
    _count: {
        createdTickets: number;
        assignedTickets: number;
        badges: number;
        comments: number;
    };
    recentBadges: Array<{
        id: string;
        name: string;
        icon: string;
        tier: string;
        earnedAt: string;
    }>;
}

export default function ProfilePage() {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState('');
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await fetch('/api/profile');
                const data = await res.json();
                setUser(data.user);
                setName(data.user?.name || '');
            } catch (error) {
                console.error('Error loading profile:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, []);

    const handleSave = async () => {
        if (!name.trim()) return;

        setSaving(true);
        try {
            const res = await fetch('/api/profile', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: name.trim() }),
            });

            if (res.ok) {
                const data = await res.json();
                setUser(prev => prev ? { ...prev, name: data.user.name } : null);
                setEditing(false);
                setMessage({ type: 'success', text: 'Profil güncellendi!' });
                setTimeout(() => setMessage(null), 3000);
            } else {
                const error = await res.json();
                setMessage({ type: 'error', text: error.error || 'Bir hata oluştu' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Bağlantı hatası' });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className={styles.page}>
                <div className={styles.loadingContainer}>
                    <div className={styles.spinner}></div>
                    <p>Profil yükleniyor...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className={styles.page}>
                <div className={styles.error}>
                    <h2>Profil yüklenemedi</h2>
                </div>
            </div>
        );
    }

    const levelProgress = calculateLevelProgress(user.totalPoints);
    const isConsultant = ['CONSULTANT', 'SERVICE_DESK', 'CSM', 'ADMIN'].includes(user.role);

    return (
        <div className={styles.page}>
            {message && (
                <div className={`${styles.message} ${styles[message.type]}`}>
                    {message.text}
                </div>
            )}

            <div className={styles.header}>
                <div className={styles.avatarSection}>
                    <div className={styles.avatar}>
                        {user.avatar ? (
                            <img src={user.avatar} alt={user.name} />
                        ) : (
                            user.name.charAt(0).toUpperCase()
                        )}
                    </div>
                    <div className={styles.levelBadge}>Lv.{user.level}</div>
                </div>

                <div className={styles.userInfo}>
                    {editing ? (
                        <div className={styles.editForm}>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="input"
                                placeholder="Adınız"
                            />
                            <div className={styles.editActions}>
                                <button
                                    className="btn btn-primary"
                                    onClick={handleSave}
                                    disabled={saving || !name.trim()}
                                >
                                    {saving ? 'Kaydediliyor...' : 'Kaydet'}
                                </button>
                                <button
                                    className="btn btn-secondary"
                                    onClick={() => {
                                        setEditing(false);
                                        setName(user.name);
                                    }}
                                >
                                    İptal
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <h1 className={styles.name}>
                                {user.name}
                                <button
                                    className={styles.editBtn}
                                    onClick={() => setEditing(true)}
                                    title="Düzenle"
                                >
                                    ✏️
                                </button>
                            </h1>
                        </>
                    )}
                    <p className={styles.email}>{user.email}</p>
                    <span className={styles.role}>{getRoleDisplayName(user.role)}</span>
                </div>

                <div className={styles.levelCard}>
                    <div className={styles.levelHeader}>
                        <span className={styles.levelTitle}>{getLevelTitle(user.level)}</span>
                        <span className={styles.points}>🏆 {user.totalPoints.toLocaleString()} puan</span>
                    </div>
                    <div className="progress">
                        <div className="progress-bar" style={{ width: `${levelProgress}%` }} />
                    </div>
                    <p className={styles.levelHint}>Sonraki seviyeye: %{100 - levelProgress}</p>
                </div>
            </div>

            {/* Stats */}
            <div className={styles.statsGrid}>
                {isConsultant ? (
                    <>
                        <div className={styles.statCard}>
                            <span className={styles.statIcon}>✅</span>
                            <span className={styles.statValue}>{user.resolvedTickets}</span>
                            <span className={styles.statLabel}>Çözülen Ticket</span>
                        </div>
                        <div className={styles.statCard}>
                            <span className={styles.statIcon}>📋</span>
                            <span className={styles.statValue}>{user._count.assignedTickets}</span>
                            <span className={styles.statLabel}>Atanan Ticket</span>
                        </div>
                    </>
                ) : (
                    <div className={styles.statCard}>
                        <span className={styles.statIcon}>🎫</span>
                        <span className={styles.statValue}>{user._count.createdTickets}</span>
                        <span className={styles.statLabel}>Açılan Ticket</span>
                    </div>
                )}
                <div className={styles.statCard}>
                    <span className={styles.statIcon}>💬</span>
                    <span className={styles.statValue}>{user._count.comments}</span>
                    <span className={styles.statLabel}>Yorum</span>
                </div>
                <div className={styles.statCard}>
                    <span className={styles.statIcon}>🔥</span>
                    <span className={styles.statValue}>{user.streak}</span>
                    <span className={styles.statLabel}>Gün Streak</span>
                </div>
                <div className={styles.statCard}>
                    <span className={styles.statIcon}>🎖️</span>
                    <span className={styles.statValue}>{user._count.badges}</span>
                    <span className={styles.statLabel}>Rozet</span>
                </div>
            </div>

            {/* Recent Badges */}
            {user.recentBadges.length > 0 && (
                <div className={styles.section}>
                    <h2 className={styles.sectionTitle}>🎖️ Son Kazanılan Rozetler</h2>
                    <div className={styles.badgesList}>
                        {user.recentBadges.map(badge => (
                            <div key={badge.id} className={styles.badgeItem}>
                                <span className={styles.badgeIcon}>{badge.icon}</span>
                                <div className={styles.badgeInfo}>
                                    <span className={styles.badgeName}>{badge.name}</span>
                                    <span className={styles.badgeTier}>{badge.tier}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Member Since */}
            <div className={styles.footer}>
                <p>
                    📅 Üyelik: {new Date(user.createdAt).toLocaleDateString('tr-TR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    })}
                </p>
            </div>
        </div>
    );
}
