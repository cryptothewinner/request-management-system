import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sapService } from '@/lib/services/sapService';

// GET /api/categories - Get all categories with support teams (hierarchical)
// Updated to use sapService for SAP mode
export async function GET() {
    try {
        // Get hierarchical categories from SAP service
        const sapCategories = await sapService.getCategories();

        // Also get local Prisma categories for backward compatibility
        const localCategories = await prisma.category.findMany({
            where: { isActive: true },
            include: {
                callReasons: {
                    where: { isActive: true },
                    orderBy: { order: 'asc' },
                },
            },
            orderBy: { order: 'asc' },
        });

        return NextResponse.json({
            // SAP hierarchical structure
            categories: sapCategories.categories,
            supportTeams: sapCategories.supportTeams,
            // Legacy format for backward compat
            localCategories: localCategories
        });
    } catch (error) {
        console.error('Get categories error:', error);
        return NextResponse.json(
            { error: 'Failed to load categories' },
            { status: 500 }
        );
    }
}

// POST /api/categories - Create category (Admin only)
export async function POST(request: NextRequest) {
    try {
        const userId = request.cookies.get('userId')?.value;

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Check if user is admin
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user || user.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { name, description, icon, color } = await request.json();

        if (!name) {
            return NextResponse.json(
                { error: 'Kategori adı zorunludur' },
                { status: 400 }
            );
        }

        const category = await prisma.category.create({
            data: {
                name,
                description,
                icon,
                color: color || '#3b82f6',
            },
        });

        return NextResponse.json({ category }, { status: 201 });
    } catch (error) {
        console.error('Create category error:', error);
        return NextResponse.json(
            { error: 'Failed to create category' },
            { status: 500 }
        );
    }
}
