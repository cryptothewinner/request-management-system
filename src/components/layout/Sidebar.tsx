'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Sidebar.module.css';
import type { User } from '@/types';
import { getRoleDisplayName, getLevelTitle, getPointsForNextLevel } from '@/lib/utils';

interface SidebarProps {
    user: User;
    isOpen: boolean;
    onToggle: () => void;
}

const menuItems = [
    { href: '/dashboard', icon: '📊', label: 'Dashboard' },
    { href: '/tickets', icon: '🎫', label: 'Tüm Ticketlar' },
    { href: '/my-tickets', icon: '📋', label: 'Ticketlarım' },
    { href: '/tickets/new', icon: '➕', label: 'Yeni Ticket' },
    { divider: true },
    { href: '/achievements', icon: '🏆', label: 'Başarımlar' },
    { href: '/leaderboard', icon: '🥇', label: 'Liderlik Tablosu' },
    { divider: true },
    { href: '/profile', icon: '👤', label: 'Profilim' },
    { href: '/settings', icon: '⚙️', label: 'Ayarlar' },
];

const adminMenuItems = [
    { divider: true },
    { href: '/admin/users', icon: '👥', label: 'Kullanıcılar' },
    { href: '/admin/categories', icon: '📁', label: 'Kategoriler' },
    { href: '/admin/settings', icon: '⚙️', label: 'Sistem Ayarları' },
];

export default function Sidebar({ user, isOpen, onToggle }: SidebarProps) {
    const pathname = usePathname();
    const levelProgress = getPointsForNextLevel(user.totalPoints);

    const canViewReports = ['ADMIN', 'CONSULTANT', 'SERVICE_DESK'].includes(user.role);

    let allMenuItems = [...menuItems];
    if (canViewReports) {
        // Insert reports link before the first divider (index 4 in original list)
        allMenuItems.splice(4, 0, { href: '/reports', icon: '📈', label: 'Raporlar' });
    }

    if (user.role === 'ADMIN') {
        allMenuItems = [...allMenuItems, ...adminMenuItems];
    }

    return (
        <>
            {/* Mobile Overlay */}
            {isOpen && <div className={styles.overlay} onClick={onToggle} />}

            <aside className={`${styles.sidebar} ${isOpen ? styles.open : styles.closed}`}>
                {/* Logo */}
                <div className={styles.logoSection}>
                    <Link href="/dashboard" className={styles.logo}>
                        <span className={styles.logoIcon}>🎯</span>
                        {isOpen && <span className={styles.logoText}>BTC ITSM</span>}
                    </Link>
                    <button className={styles.toggleBtn} onClick={onToggle}>
                        {isOpen ? '◀' : '▶'}
                    </button>
                </div>

                {/* User Info */}
                {isOpen && (
                    <div className={styles.userSection}>
                        <div className={styles.avatar}>
                            {user.avatar ? (
                                <img src={user.avatar} alt={user.name} />
                            ) : (
                                user.name.charAt(0).toUpperCase()
                            )}
                        </div>
                        <div className={styles.userInfo}>
                            <h4>{user.name}</h4>
                            <span className={styles.role}>{getRoleDisplayName(user.role)}</span>
                        </div>
                        <div className={styles.levelInfo}>
                            <div className={styles.levelHeader}>
                                <span className={styles.levelBadge}>Lv.{user.level}</span>
                                <span className={styles.levelTitle}>{getLevelTitle(user.level)}</span>
                            </div>
                            <div className={styles.progressBar}>
                                <div
                                    className={styles.progressFill}
                                    style={{ width: `${levelProgress.progress}%` }}
                                />
                            </div>
                            <div className={styles.pointsDisplay}>
                                <span>🏆 {user.totalPoints.toLocaleString()} puan</span>
                                {user.streak > 0 && (
                                    <span className={styles.streak}>🔥 {user.streak} gün</span>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Navigation */}
                <nav className={styles.nav}>
                    {allMenuItems.map((item, index) => {
                        if ('divider' in item) {
                            return isOpen ? <div key={index} className={styles.divider} /> : null;
                        }

                        const isActive = pathname === item.href ||
                            (item.href !== '/dashboard' && pathname.startsWith(item.href));

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`${styles.navItem} ${isActive ? styles.active : ''}`}
                                title={!isOpen ? item.label : undefined}
                            >
                                <span className={styles.navIcon}>{item.icon}</span>
                                {isOpen && <span className={styles.navLabel}>{item.label}</span>}
                            </Link>
                        );
                    })}
                </nav>

                {/* Footer */}
                {isOpen && (
                    <div className={styles.footer}>
                        <Link href="/help" className={styles.footerLink}>
                            <span>❓</span>
                            <span>Yardım</span>
                        </Link>
                    </div>
                )}
            </aside>
        </>
    );
}
