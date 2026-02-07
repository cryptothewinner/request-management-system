'use client';

import { useEffect, useState } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell
} from 'recharts';
import styles from './page.module.css';

interface ReportData {
    ticketsByStatus: { name: string; value: number }[];
    ticketsByPriority: { name: string; value: number }[];
    performance: { name: string; tickets: number }[];
    slaStats: { name: string; value: number; color: string }[];
    totalTickets: number;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export default function ReportsPage() {
    const [data, setData] = useState<ReportData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchReports = async () => {
            try {
                const res = await fetch('/api/reports');
                if (!res.ok) {
                    if (res.status === 403) setError('Yetkiniz yok.');
                    else setError('Veri yüklenemedi.');
                    return;
                }
                const json = await res.json();
                setData(json);
            } catch (e) {
                console.error(e);
                setError('Bir hata oluştu.');
            } finally {
                setLoading(false);
            }
        };

        fetchReports();
    }, []);

    if (loading) return <div className={styles.loading}>Raporlar hazırlanıyor...</div>;
    if (error) return <div className={styles.error}>{error}</div>;
    if (!data) return null;

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Sistem Raporları</h1>

            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <h3>Toplam Bilet</h3>
                    <p className={styles.statValue}>{data.totalTickets}</p>
                </div>
                {/* Add more summary stats if needed */}
            </div>

            <div className={styles.chartsGrid}>
                {/* Status Distribution */}
                <div className={styles.chartCard}>
                    <h3>Bilet Durum Dağılımı</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={data.ticketsByStatus}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                {data.ticketsByStatus.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                {/* Priority Distribution */}
                <div className={styles.chartCard}>
                    <h3>Öncelik Dağılımı</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={data.ticketsByPriority}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="value" fill="#8884d8" name="Bilet Sayısı" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* SLA Stats */}
                <div className={styles.chartCard}>
                    <h3>SLA Uyumluluğu</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={data.slaStats}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {data.slaStats.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                {/* Consultant Performance */}
                <div className={styles.chartCard}>
                    <h3>Danışman Performansı (Top 10)</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={data.performance} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" />
                            <YAxis dataKey="name" type="category" width={100} />
                            <Tooltip />
                            <Bar dataKey="tickets" fill="#82ca9d" name="Atanan Bilet" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}
