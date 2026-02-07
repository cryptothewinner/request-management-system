import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-inter',
});

export const metadata: Metadata = {
    title: 'Talep Yönetim Sistemi',
    description: 'Kurumsal düzeyde talep yönetimi ve gamification platformu',
    keywords: ['ticket', 'talep', 'yönetim', 'crm', 'helpdesk'],
    authors: [{ name: 'Request Management Team' }],
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="tr" className={inter.variable}>
            <body>{children}</body>
        </html>
    );
}
