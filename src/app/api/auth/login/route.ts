import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function POST(request: NextRequest) {
    try {
        const { email, password } = await request.json();

        if (!email || !password) {
            return NextResponse.json(
                { error: 'E-posta ve şifre gerekli' },
                { status: 400 }
            );
        }

        // Find user
        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'Kullanıcı bulunamadı' },
                { status: 401 }
            );
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);

        if (!isValidPassword) {
            return NextResponse.json(
                { error: 'Geçersiz şifre' },
                { status: 401 }
            );
        }

        // Update streak and last login
        const now = new Date();
        const lastLogin = user.lastLoginAt;
        let newStreak = user.streak;

        if (lastLogin) {
            const diffHours = (now.getTime() - lastLogin.getTime()) / (1000 * 60 * 60);
            if (diffHours <= 48) {
                newStreak += 1;
            } else {
                newStreak = 1;
            }
        } else {
            newStreak = 1;
        }

        // Update user
        await prisma.user.update({
            where: { id: user.id },
            data: {
                lastLoginAt: now,
                streak: newStreak,
            },
        });

        // Add daily login points
        await prisma.pointTransaction.create({
            data: {
                userId: user.id,
                points: 5,
                reason: 'Günlük giriş',
                referenceType: 'DAILY_LOGIN',
            },
        });

        // Update total points
        await prisma.user.update({
            where: { id: user.id },
            data: {
                totalPoints: { increment: 5 },
            },
        });

        // Return user data (without password)
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { password: _pass, ...userWithoutPassword } = user;

        // In a real app, you would set a session cookie here
        const response = NextResponse.json({
            success: true,
            user: {
                ...userWithoutPassword,
                streak: newStreak,
            },
        });

        // Set a simple session cookie (in production, use proper session management)
        response.cookies.set('userId', user.id, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 1 week
        });

        return response;
    } catch (error) {
        console.error('Login error:', error);
        return NextResponse.json(
            { error: 'Giriş sırasında bir hata oluştu' },
            { status: 500 }
        );
    }
}
