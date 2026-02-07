'use client';

import { useEffect, useState } from 'react';
import styles from './page.module.css';

interface Badge {
    id: string;
    name: string;
    description: string;
    icon: string;
    tier: string;
    category: string;
    pointsRequired: number;
    earned: boolean;
    earnedAt?: string;
}

interface Quest {
    id: string;
    name: string;
    description: string;
    type: string;
    progress: number;
    target: number;
    points: number;
    completed: boolean;
    completedAt?: string;
}

export default function AchievementsPage() {
    const [badges, setBadges] = useState<Badge[]>([]);
    const [quests, setQuests] = useState<Quest[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'badges' | 'quests'>('badges');

    useEffect(() => {
        const fetchAchievements = async () => {
            try {
                const res = await fetch('/api/achievements');
                const data = await res.json();
                setBadges(data.badges || []);
                setQuests(data.quests || []);
            } catch (error) {
                console.error('Error loading achievements:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchAchievements();
    }, []);

    const getTierColor = (tier: string) => {
        switch (tier) {
            case 'BRONZE': return '#CD7F32';
            case 'SILVER': return '#C0C0C0';
            case 'GOLD': return '#FFD700';
            case 'PLATINUM': return '#E5E4E2';
            case 'DIAMOND': return '#B9F2FF';
            default: return '#3b82f6';
        }
    };

    const getTierName = (tier: string) => {
        switch (tier) {
            case 'BRONZE': return 'Bronz';
            case 'SILVER': return 'Gümüş';
            case 'GOLD': return 'Altın';
            case 'PLATINUM': return 'Platin';
            case 'DIAMOND': return 'Elmas';
            default: return tier;
        }
    };

    const getQuestTypeLabel = (type: string) => {
        switch (type) {
            case 'DAILY': return 'Günlük';
            case 'WEEKLY': return 'Haftalık';
            case 'MONTHLY': return 'Aylık';
            case 'SPECIAL': return 'Özel';
            default: return type;
        }
    };

    const earnedCount = badges.filter(b => b.earned).length;
    const completedQuests = quests.filter(q => q.completed).length;
    const activeQuests = quests.filter(q => !q.completed);

    if (loading) {
        return (
            <div className={styles.page}>
                <div className={styles.header}>
                    <h1>🏆 Başarımlar</h1>
                </div>
                <div className={styles.loading}>
                    {[1, 2, 3, 4, 5, 6].map(i => (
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
                    <h1>🏆 Başarımlar</h1>
                    <p>Rozetlerinizi kazanın ve görevleri tamamlayın</p>
                </div>
                <div className={styles.stats}>
                    <div className={styles.statItem}>
                        <span className={styles.statValue}>{earnedCount}/{badges.length}</span>
                        <span className={styles.statLabel}>Rozet</span>
                    </div>
                    <div className={styles.statItem}>
                        <span className={styles.statValue}>{completedQuests}</span>
                        <span className={styles.statLabel}>Görev Tamamlandı</span>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className={styles.tabs}>
                <button
                    className={`${styles.tab} ${activeTab === 'badges' ? styles.active : ''}`}
                    onClick={() => setActiveTab('badges')}
                >
                    🎖️ Rozetler ({earnedCount}/{badges.length})
                </button>
                <button
                    className={`${styles.tab} ${activeTab === 'quests' ? styles.active : ''}`}
                    onClick={() => setActiveTab('quests')}
                >
                    🎯 Görevler ({activeQuests.length} aktif)
                </button>
            </div>

            {/* Badges */}
            {activeTab === 'badges' && (
                <div className={styles.badgesGrid}>
                    {badges.map(badge => (
                        <div
                            key={badge.id}
                            className={`${styles.badgeCard} ${badge.earned ? styles.earned : styles.locked}`}
                        >
                            <div
                                className={styles.badgeIcon}
                                style={{
                                    borderColor: badge.earned ? getTierColor(badge.tier) : undefined,
                                    boxShadow: badge.earned ? `0 0 20px ${getTierColor(badge.tier)}40` : undefined,
                                }}
                            >
                                {badge.earned ? badge.icon : '🔒'}
                            </div>
                            <div className={styles.badgeInfo}>
                                <h3 className={styles.badgeName}>{badge.name}</h3>
                                <p className={styles.badgeDesc}>{badge.description}</p>
                                <div className={styles.badgeMeta}>
                                    <span
                                        className={styles.tierBadge}
                                        style={{ backgroundColor: `${getTierColor(badge.tier)}20`, color: getTierColor(badge.tier) }}
                                    >
                                        {getTierName(badge.tier)}
                                    </span>
                                    <span className={styles.pointsRequired}>
                                        {badge.pointsRequired > 0 ? `${badge.pointsRequired} puan` : 'Başlangıç'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Quests */}
            {activeTab === 'quests' && (
                <div className={styles.questsSection}>
                    {/* Active Quests */}
                    {activeQuests.length > 0 && (
                        <div className={styles.questGroup}>
                            <h2 className={styles.groupTitle}>🎯 Aktif Görevler</h2>
                            <div className={styles.questsList}>
                                {activeQuests.map(quest => {
                                    const progressPercent = Math.round((quest.progress / quest.target) * 100);
                                    return (
                                        <div key={quest.id} className={styles.questCard}>
                                            <div className={styles.questHeader}>
                                                <div className={styles.questInfo}>
                                                    <span className={styles.questType}>{getQuestTypeLabel(quest.type)}</span>
                                                    <h3 className={styles.questName}>{quest.name}</h3>
                                                </div>
                                                <span className={styles.questPoints}>+{quest.points} puan</span>
                                            </div>
                                            <p className={styles.questDesc}>{quest.description}</p>
                                            <div className={styles.questProgress}>
                                                <div className="progress">
                                                    <div
                                                        className="progress-bar"
                                                        style={{ width: `${progressPercent}%` }}
                                                    />
                                                </div>
                                                <span className={styles.progressText}>
                                                    {quest.progress}/{quest.target}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Completed Quests */}
                    {completedQuests > 0 && (
                        <div className={styles.questGroup}>
                            <h2 className={styles.groupTitle}>✅ Tamamlanan Görevler</h2>
                            <div className={styles.questsList}>
                                {quests.filter(q => q.completed).map(quest => (
                                    <div key={quest.id} className={`${styles.questCard} ${styles.completed}`}>
                                        <div className={styles.questHeader}>
                                            <div className={styles.questInfo}>
                                                <span className={styles.questType}>{getQuestTypeLabel(quest.type)}</span>
                                                <h3 className={styles.questName}>{quest.name}</h3>
                                            </div>
                                            <span className={styles.questPointsEarned}>✓ +{quest.points}</span>
                                        </div>
                                        <p className={styles.questDesc}>{quest.description}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
