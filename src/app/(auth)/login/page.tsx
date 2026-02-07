'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from '../auth.module.css';

export default function LoginPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Giriş başarısız');
            }

            // Redirect to dashboard on success
            router.push('/dashboard');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const fillDemoCredentials = (role: string) => {
        const credentials: Record<string, { email: string; password: string }> = {
            customer: { email: 'customer@demo.com', password: 'demo123' },
            servicedesk: { email: 'servicedesk@demo.com', password: 'demo123' },
            consultant: { email: 'consultant@demo.com', password: 'demo123' },
            csm: { email: 'csm@demo.com', password: 'demo123' },
            admin: { email: 'admin@demo.com', password: 'demo123' },
        };
        setFormData(credentials[role] || credentials.customer);
    };

    return (
        <div className={styles.container}>
            {/* Background */}
            <div className={styles.bgGradient} />
            <div className={styles.bgPattern} />

            <div className={styles.authWrapper}>
                {/* Left Side - Branding */}
                <div className={styles.brandingSide}>
                    <Link href="/" className={styles.logo}>
                        <span className={styles.logoIcon}>🎯</span>
                        <span className={styles.logoText}>TalepYS</span>
                    </Link>

                    <div className={styles.brandingContent}>
                        <h1>Hoş Geldiniz!</h1>
                        <p>
                            Kurumsal düzeyde talep yönetimi platformuna giriş yapın ve
                            ekibinizin verimliliğini artırın.
                        </p>

                        <div className={styles.features}>
                            <div className={styles.feature}>
                                <span className={styles.featureIcon}>✨</span>
                                <span>SAP kalitesinde sistem</span>
                            </div>
                            <div className={styles.feature}>
                                <span className={styles.featureIcon}>🎮</span>
                                <span>Gamification ile motivasyon</span>
                            </div>
                            <div className={styles.feature}>
                                <span className={styles.featureIcon}>📊</span>
                                <span>Gerçek zamanlı analitik</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Side - Form */}
                <div className={styles.formSide}>
                    <div className={styles.formContainer}>
                        <div className={styles.formHeader}>
                            <h2>Giriş Yap</h2>
                            <p>Hesabınıza giriş yaparak devam edin</p>
                        </div>

                        <form onSubmit={handleSubmit} className={styles.form}>
                            {error && (
                                <div className={styles.error}>
                                    <span>⚠️</span> {error}
                                </div>
                            )}

                            <div className="input-group">
                                <label htmlFor="email" className="input-label">
                                    E-posta
                                </label>
                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="input"
                                    placeholder="ornek@sirket.com"
                                    required
                                />
                            </div>

                            <div className="input-group">
                                <label htmlFor="password" className="input-label">
                                    Şifre
                                </label>
                                <input
                                    type="password"
                                    id="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    className="input"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>

                            <div className={styles.formOptions}>
                                <label className={styles.rememberMe}>
                                    <input type="checkbox" />
                                    <span>Beni hatırla</span>
                                </label>
                                <Link href="/forgot-password" className={styles.forgotLink}>
                                    Şifremi unuttum
                                </Link>
                            </div>

                            <button
                                type="submit"
                                className={`btn btn-primary btn-lg ${styles.submitBtn}`}
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <span className={styles.spinner}></span>
                                        Giriş yapılıyor...
                                    </>
                                ) : (
                                    'Giriş Yap'
                                )}
                            </button>
                        </form>

                        <div className={styles.divider}>
                            <span>veya demo ile deneyin</span>
                        </div>

                        <div className={styles.demoButtons}>
                            <button
                                type="button"
                                onClick={() => fillDemoCredentials('customer')}
                                className={`btn btn-secondary ${styles.demoBtn}`}
                            >
                                👤 Müşteri
                            </button>
                            <button
                                type="button"
                                onClick={() => fillDemoCredentials('servicedesk')}
                                className={`btn btn-secondary ${styles.demoBtn}`}
                            >
                                🎧 Servis Masası
                            </button>
                            <button
                                type="button"
                                onClick={() => fillDemoCredentials('consultant')}
                                className={`btn btn-secondary ${styles.demoBtn}`}
                            >
                                💼 Danışman
                            </button>
                            <button
                                type="button"
                                onClick={() => fillDemoCredentials('csm')}
                                className={`btn btn-secondary ${styles.demoBtn}`}
                            >
                                🌟 CSM
                            </button>
                            <button
                                type="button"
                                onClick={() => fillDemoCredentials('admin')}
                                className={`btn btn-secondary ${styles.demoBtn}`}
                            >
                                ⚙️ Admin
                            </button>
                        </div>

                        <p className={styles.switchAuth}>
                            Hesabınız yok mu?{' '}
                            <Link href="/register">Kayıt olun</Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
