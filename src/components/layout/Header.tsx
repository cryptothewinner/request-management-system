'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './Header.module.css';
import type { User, Notification } from '@/types';

interface HeaderProps {
    user: User;
    onMenuClick: () => void;
}

export default function Header({ user, onMenuClick }: HeaderProps) {
    const router = useRouter();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showUserMenu, setShowUserMenu] = useState(false);

    useEffect(() => {
        // Fetch notifications
        const fetchNotifications = async () => {
            try {
                const res = await fetch('/api/notifications');
                if (res.ok) {
                    const data = await res.json();
                    setNotifications(data.notifications || []);
                }
            } catch {
                // Silently fail
            }
        };

        fetchNotifications();
    }, []);

    const handleLogout = async () => {
        try {
            await fetch('/api/auth/me', { method: 'DELETE' });
            router.push('/login');
        } catch {
            router.push('/login');
        }
    };

    const unreadCount = notifications.filter(n => !n.isRead).length;

    return (
        <header className={styles.header}>
            <div className={styles.leftSection}>
                <button className={styles.menuBtn} onClick={onMenuClick}>
                    ☰
                </button>
                <div className={styles.searchBox}>
                    <span className={styles.searchIcon}>🔍</span>
                    <input
                        type="text"
                        placeholder="Ticket ara (ID, başlık, açıklama...)"
                        className={styles.searchInput}
                    />
                    <kbd className={styles.searchShortcut}>⌘K</kbd>
                </div>
            </div>

            <div className={styles.rightSection}>
                {/* Quick Actions */}
                <Link href="/tickets/new" className={`btn btn-primary ${styles.createBtn}`}>
                    <span>➕</span>
                    <span className={styles.createBtnText}>Yeni Ticket</span>
                </Link>

                {/* Notifications */}
                <div className={styles.notificationWrapper}>
                    <button
                        className={styles.iconBtn}
                        onClick={() => setShowNotifications(!showNotifications)}
                    >
                        🔔
                        {unreadCount > 0 && (
                            <span className={styles.badge}>{unreadCount}</span>
                        )}
                    </button>

                    {showNotifications && (
                        <div className={styles.dropdown}>
                            <div className={styles.dropdownHeader}>
                                <h4>Bildirimler</h4>
                                {unreadCount > 0 && (
                                    <button className={styles.markAllRead}>Tümünü okundu işaretle</button>
                                )}
                            </div>
                            <div className={styles.dropdownContent}>
                                {notifications.length === 0 ? (
                                    <p className={styles.emptyState}>Bildirim yok</p>
                                ) : (
                                    notifications.slice(0, 5).map(notification => (
                                        <Link
                                            key={notification.id}
                                            href={notification.link || '#'}
                                            className={`${styles.notificationItem} ${!notification.isRead ? styles.unread : ''}`}
                                        >
                                            <div className={styles.notificationIcon}>
                                                {notification.type === 'BADGE_EARNED' ? '🏆' :
                                                    notification.type === 'TICKET_UPDATE' ? '🎫' :
                                                        notification.type === 'POINTS' ? '⭐' : '📢'}
                                            </div>
                                            <div className={styles.notificationContent}>
                                                <p className={styles.notificationTitle}>{notification.title}</p>
                                                <p className={styles.notificationMessage}>{notification.message}</p>
                                            </div>
                                        </Link>
                                    ))
                                )}
                            </div>
                            {notifications.length > 5 && (
                                <Link href="/notifications" className={styles.dropdownFooter}>
                                    Tüm bildirimleri gör
                                </Link>
                            )}
                        </div>
                    )}
                </div>

                {/* User Menu */}
                <div className={styles.userMenuWrapper}>
                    <button
                        className={styles.userBtn}
                        onClick={() => setShowUserMenu(!showUserMenu)}
                    >
                        <div className={styles.userAvatar}>
                            {user.avatar ? (
                                <img src={user.avatar} alt={user.name} />
                            ) : (
                                user.name.charAt(0).toUpperCase()
                            )}
                        </div>
                        <span className={styles.userName}>{user.name.split(' ')[0]}</span>
                        <span className={styles.chevron}>▼</span>
                    </button>

                    {showUserMenu && (
                        <div className={styles.dropdown}>
                            <div className={styles.dropdownContent}>
                                <Link href="/profile" className={styles.menuItem}>
                                    👤 Profilim
                                </Link>
                                <Link href="/achievements" className={styles.menuItem}>
                                    🏆 Başarımlar
                                </Link>
                                <Link href="/settings" className={styles.menuItem}>
                                    ⚙️ Ayarlar
                                </Link>
                                <div className={styles.menuDivider} />
                                <button onClick={handleLogout} className={styles.menuItem}>
                                    🚪 Çıkış Yap
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Click outside to close dropdowns */}
            {(showNotifications || showUserMenu) && (
                <div
                    className={styles.backdrop}
                    onClick={() => {
                        setShowNotifications(false);
                        setShowUserMenu(false);
                    }}
                />
            )}
        </header>
    );
}
