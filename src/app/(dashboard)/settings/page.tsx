'use client';

import { useState } from 'react';
import styles from './page.module.css';

export default function SettingsPage() {
    const [settings, setSettings] = useState({
        notifications: {
            email: true,
            push: true,
            marketing: false,
            weeklyDigest: true
        },
        appearance: {
            theme: 'dark',
            compactMode: false,
            fontSize: 'medium'
        },
        language: 'tr'
    });

    const handleToggle = (category: string, setting: string) => {
        setSettings(prev => ({
            ...prev,
            [category]: {
                // @ts-ignore
                ...prev[category],
                // @ts-ignore
                [setting]: !prev[category][setting]
            }
        }));
    };

    const handleSelect = (setting: string, value: string) => {
        setSettings(prev => ({
            ...prev,
            [setting]: value
        }));
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1>Ayarlar</h1>
                <p>Uygulama tercihlerinizi buradan yönetebilirsiniz.</p>
            </div>

            {/* Appearance Settings */}
            <div className={styles.section}>
                <div className={styles.sectionHeader}>
                    <span className={styles.sectionIcon}>🎨</span>
                    <h2>Görünüm</h2>
                </div>

                <div className={styles.settingItem}>
                    <div className={styles.settingInfo}>
                        <h3>Tema</h3>
                        <p>Uygulama temasını seçin</p>
                    </div>
                    <select
                        className={styles.select}
                        value={settings.appearance.theme}
                        // @ts-ignore
                        onChange={(e) => {
                            // @ts-ignore
                            setSettings({ ...settings, appearance: { ...settings.appearance, theme: e.target.value } })
                        }}
                    >
                        <option value="light">Aydınlık</option>
                        <option value="dark">Karanlık</option>
                        <option value="system">Sistem</option>
                    </select>
                </div>

                <div className={styles.settingItem}>
                    <div className={styles.settingInfo}>
                        <h3>Kompakt Mod</h3>
                        <p>Listelerde daha fazla içerik göster</p>
                    </div>
                    <label className={styles.switch}>
                        <input
                            type="checkbox"
                            checked={settings.appearance.compactMode}
                            onChange={() => handleToggle('appearance', 'compactMode')}
                        />
                        <span className={styles.slider}></span>
                    </label>
                </div>
            </div>

            {/* Notification Settings */}
            <div className={styles.section}>
                <div className={styles.sectionHeader}>
                    <span className={styles.sectionIcon}>🔔</span>
                    <h2>Bildirimler</h2>
                </div>

                <div className={styles.settingItem}>
                    <div className={styles.settingInfo}>
                        <h3>E-posta Bildirimleri</h3>
                        <p>Önemli güncellemeleri e-posta ile al</p>
                    </div>
                    <label className={styles.switch}>
                        <input
                            type="checkbox"
                            checked={settings.notifications.email}
                            onChange={() => handleToggle('notifications', 'email')}
                        />
                        <span className={styles.slider}></span>
                    </label>
                </div>

                <div className={styles.settingItem}>
                    <div className={styles.settingInfo}>
                        <h3>Anlık Bildirimler</h3>
                        <p>Tarayıcı bildirimlerini al</p>
                    </div>
                    <label className={styles.switch}>
                        <input
                            type="checkbox"
                            checked={settings.notifications.push}
                            onChange={() => handleToggle('notifications', 'push')}
                        />
                        <span className={styles.slider}></span>
                    </label>
                </div>

                <div className={styles.settingItem}>
                    <div className={styles.settingInfo}>
                        <h3>Haftalık Özet</h3>
                        <p>Haftalık aktivite raporu al</p>
                    </div>
                    <label className={styles.switch}>
                        <input
                            type="checkbox"
                            checked={settings.notifications.weeklyDigest}
                            onChange={() => handleToggle('notifications', 'weeklyDigest')}
                        />
                        <span className={styles.slider}></span>
                    </label>
                </div>
            </div>

            {/* Account Settings Link */}
            <div className={styles.section}>
                <div className={styles.sectionHeader}>
                    <span className={styles.sectionIcon}>👤</span>
                    <h2>Hesap</h2>
                </div>

                <div className={styles.settingItem}>
                    <div className={styles.settingInfo}>
                        <h3>Profil Bilgileri</h3>
                        <p>Kişisel bilgilerinizi ve şifrenizi profil sayfasından güncelleyebilirsiniz.</p>
                    </div>
                    <a href="/profile" className="btn btn-secondary btn-sm">
                        Profile Git
                    </a>
                </div>
            </div>

            <div className={styles.actions}>
                <button className="btn btn-primary" onClick={() => alert('Ayarlar kaydedildi!')}>
                    Kaydet
                </button>
            </div>
        </div>
    );
}
