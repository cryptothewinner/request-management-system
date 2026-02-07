'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from '../auth.module.css';

export default function RegisterPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: 'CUSTOMER',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError('Şifreler eşleşmiyor');
            return;
        }

        if (formData.password.length < 6) {
            setError('Şifre en az 6 karakter olmalı');
            return;
        }

        setLoading(true);

        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: formData.name,
                    email: formData.email,
                    password: formData.password,
                    role: formData.role,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Kayıt başarısız');
            }

            // Redirect to login on success
            router.push('/login?registered=true');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Bir hata oluştu');
        } finally {
            setLoading(false);
        }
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
                        <h1>Aramıza Katılın!</h1>
                        <p>
                            Hesap oluşturarak kurumsal talep yönetimi platformunun
                            tüm özelliklerinden yararlanın.
                        </p>

                        <div className={styles.features}>
                            <div className={styles.feature}>
                                <span className={styles.featureIcon}>🚀</span>
                                <span>Hızlı kurulum</span>
                            </div>
                            <div className={styles.feature}>
                                <span className={styles.featureIcon}>🏆</span>
                                <span>Puan ve rozetler kazanın</span>
                            </div>
                            <div className={styles.feature}>
                                <span className={styles.featureIcon}>👥</span>
                                <span>Ekibinizle işbirliği yapın</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Side - Form */}
                <div className={styles.formSide}>
                    <div className={styles.formContainer}>
                        <div className={styles.formHeader}>
                            <h2>Kayıt Ol</h2>
                            <p>Yeni hesap oluşturun</p>
                        </div>

                        <form onSubmit={handleSubmit} className={styles.form}>
                            {error && (
                                <div className={styles.error}>
                                    <span>⚠️</span> {error}
                                </div>
                            )}

                            <div className="input-group">
                                <label htmlFor="name" className="input-label">
                                    Ad Soyad
                                </label>
                                <input
                                    type="text"
                                    id="name"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    className="input"
                                    placeholder="Ahmet Yılmaz"
                                    required
                                />
                            </div>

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
                                <label htmlFor="role" className="input-label">
                                    Rol
                                </label>
                                <select
                                    id="role"
                                    name="role"
                                    value={formData.role}
                                    onChange={handleChange}
                                    className="input"
                                >
                                    <option value="CUSTOMER">Müşteri</option>
                                    <option value="SERVICE_DESK">Servis Masası</option>
                                    <option value="CONSULTANT">Danışman</option>
                                    <option value="CSM">CSM</option>
                                    <option value="FREELANCER">Freelancer</option>
                                </select>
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
                                    minLength={6}
                                />
                            </div>

                            <div className="input-group">
                                <label htmlFor="confirmPassword" className="input-label">
                                    Şifre Tekrar
                                </label>
                                <input
                                    type="password"
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    className="input"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                className={`btn btn-primary btn-lg ${styles.submitBtn}`}
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <span className={styles.spinner}></span>
                                        Kayıt yapılıyor...
                                    </>
                                ) : (
                                    'Kayıt Ol'
                                )}
                            </button>
                        </form>

                        <p className={styles.switchAuth}>
                            Zaten hesabınız var mı?{' '}
                            <Link href="/login">Giriş yapın</Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
