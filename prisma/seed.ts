import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Starting database seed...');

    // ==========================================
    // STATUSES - User specified workflow
    // ==========================================
    const statuses = await Promise.all([
        prisma.status.upsert({
            where: { code: 'OPEN' },
            update: {},
            create: { name: 'Open', code: 'OPEN', color: '#3b82f6', order: 1, isClosed: false, description: 'Yeni açılmış talep' }
        }),
        prisma.status.upsert({
            where: { code: 'ASSIGN_TO' },
            update: {},
            create: { name: 'Assign To', code: 'ASSIGN_TO', color: '#8b5cf6', order: 2, isClosed: false, description: 'Atama bekliyor' }
        }),
        prisma.status.upsert({
            where: { code: 'WIP' },
            update: {},
            create: { name: 'Work in Process', code: 'WIP', color: '#f59e0b', order: 3, isClosed: false, description: 'Üzerinde çalışılıyor' }
        }),
        prisma.status.upsert({
            where: { code: 'CUSTOMER_ACTION' },
            update: {},
            create: { name: 'Customer Action', code: 'CUSTOMER_ACTION', color: '#ef4444', order: 4, isClosed: false, description: 'Müşteri aksiyonu bekleniyor' }
        }),
        prisma.status.upsert({
            where: { code: 'CLOSED' },
            update: {},
            create: { name: 'Closed', code: 'CLOSED', color: '#10b981', order: 5, isClosed: true, description: 'Tamamlandı' }
        }),
    ]);
    console.log('✓ Statuses created');

    // ==========================================
    // TICKET TYPES - Incident & Change Request
    // ==========================================
    const ticketTypes = await Promise.all([
        prisma.ticketType.upsert({
            where: { name: 'Incident' },
            update: {},
            create: {
                name: 'Incident',
                description: 'Acil müdahale gerektiren olay veya arıza bildirimi',
                icon: '🔥',
                color: '#ef4444',
                slaHours: 4
            }
        }),
        prisma.ticketType.upsert({
            where: { name: 'Change Request' },
            update: {},
            create: {
                name: 'Change Request',
                description: 'Değişiklik veya geliştirme talebi',
                icon: '📝',
                color: '#3b82f6',
                slaHours: 48
            }
        }),
    ]);
    console.log('✓ Ticket types created');

    // ==========================================
    // PRIORITIES
    // ==========================================
    const priorities = await Promise.all([
        prisma.priority.upsert({
            where: { name: 'Critical' },
            update: {},
            create: { name: 'Critical', color: '#dc2626', order: 1, slaMultiplier: 0.25, description: 'Kritik - Acil müdahale' }
        }),
        prisma.priority.upsert({
            where: { name: 'High' },
            update: {},
            create: { name: 'High', color: '#ef4444', order: 2, slaMultiplier: 0.5, description: 'Yüksek öncelik' }
        }),
        prisma.priority.upsert({
            where: { name: 'Medium' },
            update: {},
            create: { name: 'Medium', color: '#f59e0b', order: 3, slaMultiplier: 1, description: 'Normal öncelik' }
        }),
        prisma.priority.upsert({
            where: { name: 'Low' },
            update: {},
            create: { name: 'Low', color: '#10b981', order: 4, slaMultiplier: 2, description: 'Düşük öncelik' }
        }),
    ]);
    console.log('✓ Priorities created');

    // ==========================================
    // CONTACT TYPES
    // ==========================================
    const contactTypes = await Promise.all([
        prisma.contactType.upsert({
            where: { name: 'Phone' },
            update: {},
            create: { name: 'Phone', icon: '📞', description: 'Telefon ile iletişim' }
        }),
        prisma.contactType.upsert({
            where: { name: 'Email' },
            update: {},
            create: { name: 'Email', icon: '📧', description: 'E-posta ile iletişim' }
        }),
        prisma.contactType.upsert({
            where: { name: 'Chat' },
            update: {},
            create: { name: 'Chat', icon: '💬', description: 'Canlı sohbet' }
        }),
        prisma.contactType.upsert({
            where: { name: 'Portal' },
            update: {},
            create: { name: 'Portal', icon: '🌐', description: 'Web portal üzerinden' }
        }),
    ]);
    console.log('✓ Contact types created');

    // ==========================================
    // CATEGORIES with CALL REASONS
    // ==========================================
    const techSupport = await prisma.category.upsert({
        where: { name: 'Teknik Destek' },
        update: {},
        create: {
            name: 'Teknik Destek',
            description: 'Teknik sorunlar ve sistem arızaları',
            icon: '🔧',
            color: '#3b82f6',
            order: 1
        }
    });

    await Promise.all([
        prisma.callReason.upsert({
            where: { categoryId_name: { categoryId: techSupport.id, name: 'Sistem Hatası' } },
            update: {},
            create: { name: 'Sistem Hatası', categoryId: techSupport.id, order: 1 }
        }),
        prisma.callReason.upsert({
            where: { categoryId_name: { categoryId: techSupport.id, name: 'Performans Sorunu' } },
            update: {},
            create: { name: 'Performans Sorunu', categoryId: techSupport.id, order: 2 }
        }),
        prisma.callReason.upsert({
            where: { categoryId_name: { categoryId: techSupport.id, name: 'Bağlantı Problemi' } },
            update: {},
            create: { name: 'Bağlantı Problemi', categoryId: techSupport.id, order: 3 }
        }),
    ]);

    const billing = await prisma.category.upsert({
        where: { name: 'Faturalama' },
        update: {},
        create: {
            name: 'Faturalama',
            description: 'Fatura ve ödeme işlemleri',
            icon: '💳',
            color: '#10b981',
            order: 2
        }
    });

    await Promise.all([
        prisma.callReason.upsert({
            where: { categoryId_name: { categoryId: billing.id, name: 'Fatura Sorgulama' } },
            update: {},
            create: { name: 'Fatura Sorgulama', categoryId: billing.id, order: 1 }
        }),
        prisma.callReason.upsert({
            where: { categoryId_name: { categoryId: billing.id, name: 'Ödeme Problemi' } },
            update: {},
            create: { name: 'Ödeme Problemi', categoryId: billing.id, order: 2 }
        }),
        prisma.callReason.upsert({
            where: { categoryId_name: { categoryId: billing.id, name: 'İade Talebi' } },
            update: {},
            create: { name: 'İade Talebi', categoryId: billing.id, order: 3 }
        }),
    ]);

    const account = await prisma.category.upsert({
        where: { name: 'Hesap Yönetimi' },
        update: {},
        create: {
            name: 'Hesap Yönetimi',
            description: 'Kullanıcı hesabı işlemleri',
            icon: '👤',
            color: '#8b5cf6',
            order: 3
        }
    });

    await Promise.all([
        prisma.callReason.upsert({
            where: { categoryId_name: { categoryId: account.id, name: 'Şifre Sıfırlama' } },
            update: {},
            create: { name: 'Şifre Sıfırlama', categoryId: account.id, order: 1 }
        }),
        prisma.callReason.upsert({
            where: { categoryId_name: { categoryId: account.id, name: 'Profil Güncelleme' } },
            update: {},
            create: { name: 'Profil Güncelleme', categoryId: account.id, order: 2 }
        }),
        prisma.callReason.upsert({
            where: { categoryId_name: { categoryId: account.id, name: 'Yetki Değişikliği' } },
            update: {},
            create: { name: 'Yetki Değişikliği', categoryId: account.id, order: 3 }
        }),
    ]);

    const featureRequest = await prisma.category.upsert({
        where: { name: 'Özellik Talebi' },
        update: {},
        create: {
            name: 'Özellik Talebi',
            description: 'Yeni özellik ve geliştirme talepleri',
            icon: '✨',
            color: '#f59e0b',
            order: 4
        }
    });

    await Promise.all([
        prisma.callReason.upsert({
            where: { categoryId_name: { categoryId: featureRequest.id, name: 'Yeni Özellik' } },
            update: {},
            create: { name: 'Yeni Özellik', categoryId: featureRequest.id, order: 1 }
        }),
        prisma.callReason.upsert({
            where: { categoryId_name: { categoryId: featureRequest.id, name: 'Mevcut Özellik İyileştirme' } },
            update: {},
            create: { name: 'Mevcut Özellik İyileştirme', categoryId: featureRequest.id, order: 2 }
        }),
        prisma.callReason.upsert({
            where: { categoryId_name: { categoryId: featureRequest.id, name: 'Entegrasyon Talebi' } },
            update: {},
            create: { name: 'Entegrasyon Talebi', categoryId: featureRequest.id, order: 3 }
        }),
    ]);
    console.log('✓ Categories and call reasons created');

    // ==========================================
    // BADGES
    // ==========================================
    const badges = await Promise.all([
        // Bronze Badges
        prisma.badge.upsert({
            where: { name: 'İlk Adım' },
            update: {},
            create: {
                name: 'İlk Adım',
                description: 'İlk ticket\'ınızı oluşturdunuz!',
                icon: '🎯',
                tier: 'BRONZE',
                category: 'tickets',
                pointsRequired: 0,
                condition: JSON.stringify({ action: 'CREATE_TICKET', count: 1 })
            }
        }),
        prisma.badge.upsert({
            where: { name: 'Sohbetçi' },
            update: {},
            create: {
                name: 'Sohbetçi',
                description: '10 yorum yaparak mükemmel bir iletişimci oldunuz!',
                icon: '💬',
                tier: 'BRONZE',
                category: 'comments',
                pointsRequired: 50,
                condition: JSON.stringify({ action: 'ADD_COMMENT', count: 10 })
            }
        }),
        prisma.badge.upsert({
            where: { name: 'Hızlı Başlangıç' },
            update: {},
            create: {
                name: 'Hızlı Başlangıç',
                description: 'İlk gün 5 ticket oluşturdunuz!',
                icon: '⚡',
                tier: 'BRONZE',
                category: 'tickets',
                pointsRequired: 100,
                condition: JSON.stringify({ action: 'CREATE_TICKET', count: 5, timeframe: 'day' })
            }
        }),
        // Silver Badges
        prisma.badge.upsert({
            where: { name: 'Problem Çözücü' },
            update: {},
            create: {
                name: 'Problem Çözücü',
                description: '25 ticket çözerek gerçek bir problem çözücü oldunuz!',
                icon: '🏆',
                tier: 'SILVER',
                category: 'resolution',
                pointsRequired: 500,
                condition: JSON.stringify({ action: 'RESOLVE_TICKET', count: 25 })
            }
        }),
        prisma.badge.upsert({
            where: { name: 'Streak Master' },
            update: {},
            create: {
                name: 'Streak Master',
                description: '7 gün ardışık giriş yaptınız!',
                icon: '🔥',
                tier: 'SILVER',
                category: 'engagement',
                pointsRequired: 300,
                condition: JSON.stringify({ action: 'LOGIN_STREAK', count: 7 })
            }
        }),
        // Gold Badges
        prisma.badge.upsert({
            where: { name: 'Ticket Kralı' },
            update: {},
            create: {
                name: 'Ticket Kralı',
                description: '100 ticket çözerek efsanevi bir seviyeye ulaştınız!',
                icon: '👑',
                tier: 'GOLD',
                category: 'resolution',
                pointsRequired: 1000,
                condition: JSON.stringify({ action: 'RESOLVE_TICKET', count: 100 })
            }
        }),
        prisma.badge.upsert({
            where: { name: 'SLA Şampiyonu' },
            update: {},
            create: {
                name: 'SLA Şampiyonu',
                description: '50 ticket\'i SLA süresinde çözdünüz!',
                icon: '⭐',
                tier: 'GOLD',
                category: 'sla',
                pointsRequired: 1000,
                condition: JSON.stringify({ action: 'RESOLVE_WITHIN_SLA', count: 50 })
            }
        }),
        // Platinum Badge
        prisma.badge.upsert({
            where: { name: 'Efsane' },
            update: {},
            create: {
                name: 'Efsane',
                description: 'Toplam 5000 puan kazanarak efsanevi statüye ulaştınız!',
                icon: '🌟',
                tier: 'PLATINUM',
                category: 'points',
                pointsRequired: 5000,
                condition: JSON.stringify({ action: 'EARN_POINTS', count: 5000 })
            }
        }),
    ]);
    console.log('✓ Badges created');

    // ==========================================
    // QUESTS
    // ==========================================
    await Promise.all([
        prisma.quest.upsert({
            where: { id: 'daily-create-ticket' },
            update: {},
            create: {
                id: 'daily-create-ticket',
                name: 'Günlük Ticket',
                description: 'Bugün 3 ticket oluştur',
                type: 'DAILY',
                targetCount: 3,
                targetAction: 'CREATE_TICKET',
                points: 20
            }
        }),
        prisma.quest.upsert({
            where: { id: 'daily-comment' },
            update: {},
            create: {
                id: 'daily-comment',
                name: 'Günlük İletişim',
                description: 'Bugün 5 yorum yap',
                type: 'DAILY',
                targetCount: 5,
                targetAction: 'ADD_COMMENT',
                points: 15
            }
        }),
        prisma.quest.upsert({
            where: { id: 'weekly-resolver' },
            update: {},
            create: {
                id: 'weekly-resolver',
                name: 'Haftalık Çözümcü',
                description: 'Bu hafta 10 ticket çöz',
                type: 'WEEKLY',
                targetCount: 10,
                targetAction: 'RESOLVE_TICKET',
                points: 100
            }
        }),
        prisma.quest.upsert({
            where: { id: 'weekly-engagement' },
            update: {},
            create: {
                id: 'weekly-engagement',
                name: 'Aktif Katılımcı',
                description: 'Bu hafta her gün sisteme giriş yap',
                type: 'WEEKLY',
                targetCount: 7,
                targetAction: 'DAILY_LOGIN',
                points: 75
            }
        }),
    ]);
    console.log('✓ Quests created');

    // ==========================================
    // DEMO USERS
    // ==========================================
    const hashedPassword = await bcrypt.hash('demo123', 10);

    const adminUser = await prisma.user.upsert({
        where: { email: 'admin@demo.com' },
        update: {},
        create: {
            email: 'admin@demo.com',
            password: hashedPassword,
            name: 'Sistem Yöneticisi',
            role: 'ADMIN',
            totalPoints: 5000,
            level: 10
        }
    });

    const csm = await prisma.user.upsert({
        where: { email: 'csm@demo.com' },
        update: {},
        create: {
            email: 'csm@demo.com',
            password: hashedPassword,
            name: 'Ahmet Yılmaz',
            role: 'CSM',
            totalPoints: 2500,
            level: 6
        }
    });

    const consultant = await prisma.user.upsert({
        where: { email: 'consultant@demo.com' },
        update: {},
        create: {
            email: 'consultant@demo.com',
            password: hashedPassword,
            name: 'Zeynep Kaya',
            role: 'CONSULTANT',
            totalPoints: 1500,
            level: 5
        }
    });

    const serviceDesk = await prisma.user.upsert({
        where: { email: 'servicedesk@demo.com' },
        update: {},
        create: {
            email: 'servicedesk@demo.com',
            password: hashedPassword,
            name: 'Mehmet Demir',
            role: 'SERVICE_DESK',
            totalPoints: 800,
            level: 3
        }
    });

    const freelancer = await prisma.user.upsert({
        where: { email: 'freelancer@demo.com' },
        update: {},
        create: {
            email: 'freelancer@demo.com',
            password: hashedPassword,
            name: 'Elif Özkan',
            role: 'FREELANCER',
            totalPoints: 400,
            level: 2
        }
    });

    const customer = await prisma.user.upsert({
        where: { email: 'customer@demo.com' },
        update: {},
        create: {
            email: 'customer@demo.com',
            password: hashedPassword,
            name: 'Ali Müşteri',
            role: 'CUSTOMER',
            totalPoints: 100,
            level: 1
        }
    });

    console.log('✓ Demo users created');

    // ==========================================
    // SAMPLE TICKETS
    // ==========================================
    const openStatus = statuses.find(s => s.code === 'OPEN')!;
    const wipStatus = statuses.find(s => s.code === 'WIP')!;

    await prisma.ticket.upsert({
        where: { ticketNumber: 'TKT-0001' },
        update: {},
        create: {
            ticketNumber: 'TKT-0001',
            title: 'Sistem performans sorunu yaşıyorum',
            description: 'Son bir haftadır sistem açılırken çok yavaş çalışıyor. Özellikle sabah saatlerinde bu durum daha belirgin.',
            creatorId: customer.id,
            assigneeId: serviceDesk.id,
            categoryId: techSupport.id,
            callReasonId: (await prisma.callReason.findFirst({ where: { name: 'Performans Sorunu' } }))!.id,
            contactTypeId: contactTypes.find(c => c.name === 'Portal')!.id,
            ticketTypeId: ticketTypes.find(t => t.name === 'Incident')!.id,
            priorityId: priorities.find(p => p.name === 'High')!.id,
            statusId: wipStatus.id,
        }
    });

    await prisma.ticket.upsert({
        where: { ticketNumber: 'TKT-0002' },
        update: {},
        create: {
            ticketNumber: 'TKT-0002',
            title: 'Yeni rapor modülü talebi',
            description: 'Aylık satış raporlarını otomatik oluşturacak bir modül istiyoruz.',
            creatorId: customer.id,
            categoryId: featureRequest.id,
            callReasonId: (await prisma.callReason.findFirst({ where: { name: 'Yeni Özellik' } }))!.id,
            contactTypeId: contactTypes.find(c => c.name === 'Email')!.id,
            ticketTypeId: ticketTypes.find(t => t.name === 'Change Request')!.id,
            priorityId: priorities.find(p => p.name === 'Medium')!.id,
            statusId: openStatus.id,
        }
    });

    console.log('✓ Sample tickets created');
    console.log('🎉 Database seeding completed!');
}

main()
    .catch((e) => {
        console.error('Error seeding database:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
