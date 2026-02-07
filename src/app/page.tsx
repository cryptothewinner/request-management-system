'use client';

import Link from 'next/link';
import styles from './page.module.css';

export default function HomePage() {
    return (
        <div className={styles.container}>
            {/* Background Effects */}
            <div className={styles.bgGradient} />
            <div className={styles.bgOrbs}>
                <div className={styles.orb1} />
                <div className={styles.orb2} />
                <div className={styles.orb3} />
            </div>

            {/* Header */}
            <header className={styles.header}>
                <div className={styles.logo}>
                    <span className={styles.logoIcon}>🎯</span>
                    <span className={styles.logoText}>TalepYS</span>
                </div>
                <nav className={styles.nav}>
                    <Link href="/login" className="btn btn-ghost">
                        Giriş Yap
                    </Link>
                    <Link href="/register" className="btn btn-primary">
                        Kayıt Ol
                    </Link>
                </nav>
            </header>

            {/* Hero Section */}
            <main className={styles.main}>
                <section className={styles.hero}>
                    <div className={styles.heroContent}>
                        <div className={styles.badge}>
                            <span className={styles.badgeIcon}>✨</span>
                            <span>SAP Kalitesinde Sistem</span>
                        </div>

                        <h1 className={styles.heroTitle}>
                            Kurumsal <span className={styles.highlight}>Talep Yönetimi</span>
                            <br />Yeni Nesil Platform
                        </h1>

                        <p className={styles.heroDescription}>
                            SAP kalitesinde, Salesforce tarzı gamification özellikleri ile
                            kullanıcı deneyimini en üst seviyeye taşıyan talep yönetim sistemi.
                        </p>

                        <div className={styles.heroCta}>
                            <Link href="/register" className="btn btn-primary btn-lg">
                                Ücretsiz Başla
                                <span className={styles.ctaArrow}>→</span>
                            </Link>
                            <Link href="/login" className="btn btn-secondary btn-lg">
                                Demo Hesabı ile Dene
                            </Link>
                        </div>

                        <div className={styles.heroStats}>
                            <div className={styles.stat}>
                                <span className={styles.statValue}>99.9%</span>
                                <span className={styles.statLabel}>Uptime</span>
                            </div>
                            <div className={styles.stat}>
                                <span className={styles.statValue}>50k+</span>
                                <span className={styles.statLabel}>Ticket/Gün</span>
                            </div>
                            <div className={styles.stat}>
                                <span className={styles.statValue}>4.9</span>
                                <span className={styles.statLabel}>Kullanıcı Puanı</span>
                            </div>
                        </div>
                    </div>

                    <div className={styles.heroVisual}>
                        <div className={styles.dashboardPreview}>
                            <div className={styles.previewHeader}>
                                <div className={styles.previewDots}>
                                    <span></span><span></span><span></span>
                                </div>
                                <span>Dashboard</span>
                            </div>
                            <div className={styles.previewContent}>
                                <div className={styles.previewCard}>
                                    <span className={styles.previewCardIcon}>📊</span>
                                    <div className={styles.previewCardInfo}>
                                        <span className={styles.previewCardValue}>127</span>
                                        <span className={styles.previewCardLabel}>Açık Ticket</span>
                                    </div>
                                </div>
                                <div className={styles.previewCard}>
                                    <span className={styles.previewCardIcon}>✅</span>
                                    <div className={styles.previewCardInfo}>
                                        <span className={styles.previewCardValue}>1,432</span>
                                        <span className={styles.previewCardLabel}>Çözülen</span>
                                    </div>
                                </div>
                                <div className={styles.previewCard}>
                                    <span className={styles.previewCardIcon}>🏆</span>
                                    <div className={styles.previewCardInfo}>
                                        <span className={styles.previewCardValue}>2,500</span>
                                        <span className={styles.previewCardLabel}>Puan</span>
                                    </div>
                                </div>
                                <div className={styles.previewProgress}>
                                    <div className={styles.previewProgressLabel}>
                                        <span>Seviye 6</span>
                                        <span>75%</span>
                                    </div>
                                    <div className={styles.previewProgressBar}>
                                        <div className={styles.previewProgressFill}></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Features Section */}
                <section className={styles.features}>
                    <h2 className={styles.sectionTitle}>Neden TalepYS?</h2>
                    <p className={styles.sectionSubtitle}>
                        Kurumsal ihtiyaçlarınız için tasarlanmış kapsamlı özellikler
                    </p>

                    <div className={styles.featureGrid}>
                        <div className={styles.featureCard}>
                            <div className={styles.featureIcon}>🎯</div>
                            <h3>Akıllı Kategorileme</h3>
                            <p>Kategori, çağrı nedeni, muhatap tipi ve ticket tipi ile detaylı sınıflandırma</p>
                        </div>

                        <div className={styles.featureCard}>
                            <div className={styles.featureIcon}>🎮</div>
                            <h3>Gamification</h3>
                            <p>Puan, rozet, görev ve liderlik tablosu ile çalışan motivasyonunu artırın</p>
                        </div>

                        <div className={styles.featureCard}>
                            <div className={styles.featureIcon}>📊</div>
                            <h3>Gerçek Zamanlı Dashboard</h3>
                            <p>Anlık istatistikler, grafikler ve performans metrikleri</p>
                        </div>

                        <div className={styles.featureCard}>
                            <div className={styles.featureIcon}>🔔</div>
                            <h3>Akıllı Bildirimler</h3>
                            <p>SLA uyarıları, durum değişiklikleri ve başarım bildirimleri</p>
                        </div>

                        <div className={styles.featureCard}>
                            <div className={styles.featureIcon}>👥</div>
                            <h3>Rol Tabanlı Erişim</h3>
                            <p>Müşteri, Servis Masası, Danışman, CSM ve Freelancer rolleri</p>
                        </div>

                        <div className={styles.featureCard}>
                            <div className={styles.featureIcon}>⚡</div>
                            <h3>Hızlı İş Akışı</h3>
                            <p>Open → Assign To → WIP → Customer Action → Closed</p>
                        </div>
                    </div>
                </section>

                {/* Workflow Section */}
                <section className={styles.workflow}>
                    <h2 className={styles.sectionTitle}>Ticket Yaşam Döngüsü</h2>
                    <div className={styles.workflowSteps}>
                        <div className={styles.workflowStep}>
                            <div className={styles.stepNumber}>1</div>
                            <div className={styles.stepContent}>
                                <h4>Open</h4>
                                <p>Yeni talep oluşturulur</p>
                            </div>
                        </div>
                        <div className={styles.workflowArrow}>→</div>
                        <div className={styles.workflowStep}>
                            <div className={styles.stepNumber}>2</div>
                            <div className={styles.stepContent}>
                                <h4>Assign To</h4>
                                <p>Uzman atanır</p>
                            </div>
                        </div>
                        <div className={styles.workflowArrow}>→</div>
                        <div className={styles.workflowStep}>
                            <div className={styles.stepNumber}>3</div>
                            <div className={styles.stepContent}>
                                <h4>WIP</h4>
                                <p>Çalışma başlar</p>
                            </div>
                        </div>
                        <div className={styles.workflowArrow}>→</div>
                        <div className={styles.workflowStep}>
                            <div className={styles.stepNumber}>4</div>
                            <div className={styles.stepContent}>
                                <h4>Customer Action</h4>
                                <p>Müşteri aksiyonu beklenir</p>
                            </div>
                        </div>
                        <div className={styles.workflowArrow}>→</div>
                        <div className={styles.workflowStep}>
                            <div className={styles.stepNumber}>5</div>
                            <div className={styles.stepContent}>
                                <h4>Closed</h4>
                                <p>Talep tamamlanır</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* CTA Section */}
                <section className={styles.cta}>
                    <div className={styles.ctaCard}>
                        <h2>Hemen Başlayın</h2>
                        <p>Demo hesabı ile tüm özellikleri keşfedin</p>
                        <div className={styles.ctaButtons}>
                            <Link href="/register" className="btn btn-primary btn-lg">
                                Ücretsiz Kayıt Ol
                            </Link>
                        </div>
                        <div className={styles.demoCredentials}>
                            <p>Demo: <code>customer@demo.com</code> / <code>demo123</code></p>
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className={styles.footer}>
                <div className={styles.footerContent}>
                    <div className={styles.footerBrand}>
                        <span className={styles.logoIcon}>🎯</span>
                        <span>TalepYS</span>
                    </div>
                    <p>© 2024 Talep Yönetim Sistemi. Tüm hakları saklıdır.</p>
                </div>
            </footer>
        </div>
    );
}
