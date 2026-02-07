import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function POST(request: NextRequest) {
    try {
        const { name, email, password, role } = await request.json();

        // Validation
        if (!name || !email || !password) {
            return NextResponse.json(
                { error: 'Ad, e-posta ve şifre gerekli' },
                { status: 400 }
            );
        }

        if (password.length < 6) {
            return NextResponse.json(
                { error: 'Şifre en az 6 karakter olmalı' },
                { status: 400 }
            );
        }

        // Check if user exists
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return NextResponse.json(
                { error: 'Bu e-posta adresi zaten kayıtlı' },
                { status: 400 }
            );
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: role || 'CUSTOMER',
                totalPoints: 0,
                level: 1,
                streak: 0,
            },
        });

        // Award "First Step" badge if exists
        const firstStepBadge = await prisma.badge.findFirst({
            where: { name: 'İlk Adım' },
        });

        if (firstStepBadge) {
            await prisma.userBadge.create({
                data: {
                    userId: user.id,
                    badgeId: firstStepBadge.id,
                },
            });
        }

        // Create notification
        await prisma.notification.create({
            data: {
                userId: user.id,
                type: 'WELCOME',
                title: 'Hoş Geldiniz! 🎉',
                message: 'Talep Yönetim Sistemine hoş geldiniz. Keşfetmeye başlayın!',
                link: '/dashboard',
            },
        });

        // Return success (without password)
        const { password: _, ...userWithoutPassword } = user;

        return NextResponse.json({
            success: true,
            message: 'Kayıt başarılı',
            user: userWithoutPassword,
        }, { status: 201 });
    } catch (error) {
        console.error('Register error:', error);
        return NextResponse.json(
            { error: 'Kayıt sırasında bir hata oluştu' },
            { status: 500 }
        );
    }
}
