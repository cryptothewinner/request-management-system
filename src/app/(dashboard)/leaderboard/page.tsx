'use client';

import { useEffect, useState } from 'react';
import styles from './page.module.css';
import { getRoleDisplayName, getLevelTitle } from '@/lib/utils';

interface LeaderboardEntry {
    rank: number;
    id: string;
    name: string;
    avatar?: string;
    role: string;
    totalPoints: number;
    level: number;
    streak: number;
    badgesCount: number;
}

export default function LeaderboardPage() {
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLeaderboard = async () => {
            try {
                const res = await fetch('/api/leaderboard?limit=50');
                const data = await res.json();
                setLeaderboard(data.leaderboard || []);
            } catch (error) {
                console.error('Error loading leaderboard:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchLeaderboard();
    }, []);

    const getRankIcon = (rank: number) => {
        switch (rank) {
            case 1: return '🥇';
            case 2: return '🥈';
            case 3: return '🥉';
            default: return `#${rank}`;
        }
    };

    const getRankClass = (rank: number) => {
        switch (rank) {
            case 1: return styles.gold;
            case 2: return styles.silver;
            case 3: return styles.bronze;
            default: return '';
        }
    };

    if (loading) {
        return (
            <div className={styles.page}>
                <div className={styles.header}>
                    <h1>🏆 Liderlik Tablosu</h1>
                    <p>En yüksek puanlı kullanıcılar</p>
                </div>
                <div className={styles.loading}>
                    {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className={styles.skeleton} />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <h1>🏆 Liderlik Tablosu</h1>
                <p>En yüksek puanlı kullanıcılar</p>
            </div>

            {/* Top 3 Podium */}
            <div className={styles.podium}>
                {leaderboard.slice(0, 3).map((user, index) => (
                    <div
                        key={user.id}
                        className={`${styles.podiumCard} ${getRankClass(user.rank)}`}
                        style={{ order: index === 0 ? 1 : index === 1 ? 0 : 2 }}
                    >
                        <div className={styles.podiumRank}>{getRankIcon(user.rank)}</div>
                        <div className={styles.podiumAvatar}>
                            {user.avatar ? (
                                <img src={user.avatar} alt={user.name} />
                            ) : (
                                user.name.charAt(0).toUpperCase()
                            )}
                        </div>
                        <h3 className={styles.podiumName}>{user.name}</h3>
                        <span className={styles.podiumRole}>{getRoleDisplayName(user.role)}</span>
                        <div className={styles.podiumStats}>
                            <span className={styles.podiumPoints}>
                                🏆 {user.totalPoints.toLocaleString()}
                            </span>
                            <span className={styles.podiumLevel}>
                                Lv.{user.level} {getLevelTitle(user.level)}
                            </span>
                        </div>
                        <div className={styles.podiumMeta}>
                            <span>🔥 {user.streak} gün</span>
                            <span>🎖️ {user.badgesCount} rozet</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Full List */}
            <div className={styles.tableWrapper}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Sıra</th>
                            <th>Kullanıcı</th>
                            <th>Rol</th>
                            <th>Seviye</th>
                            <th>Streak</th>
                            <th>Rozetler</th>
                            <th>Puan</th>
                        </tr>
                    </thead>
                    <tbody>
                        {leaderboard.map(user => (
                            <tr key={user.id} className={getRankClass(user.rank)}>
                                <td className={styles.rankCell}>
                                    <span className={styles.rankBadge}>
                                        {getRankIcon(user.rank)}
                                    </span>
                                </td>
                                <td>
                                    <div className={styles.userCell}>
                                        <div className={styles.userAvatar}>
                                            {user.avatar ? (
                                                <img src={user.avatar} alt={user.name} />
                                            ) : (
                                                user.name.charAt(0).toUpperCase()
                                            )}
                                        </div>
                                        <span className={styles.userName}>{user.name}</span>
                                    </div>
                                </td>
                                <td className={styles.roleCell}>
                                    {getRoleDisplayName(user.role)}
                                </td>
                                <td>
                                    <span className={styles.levelBadge}>Lv.{user.level}</span>
                                </td>
                                <td>
                                    {user.streak > 0 ? (
                                        <span className={styles.streakBadge}>
                                            🔥 {user.streak}
                                        </span>
                                    ) : (
                                        <span className={styles.noStreak}>-</span>
                                    )}
                                </td>
                                <td>
                                    <span className={styles.badgeCount}>
                                        🎖️ {user.badgesCount}
                                    </span>
                                </td>
                                <td className={styles.pointsCell}>
                                    <span className={styles.points}>
                                        {user.totalPoints.toLocaleString()}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
