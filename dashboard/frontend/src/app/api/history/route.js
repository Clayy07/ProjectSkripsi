import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.summary.findMany({
        take: limit,
        skip: skip,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.summary.count(),
    ]);

    const formattedItems = items.map((item) => ({
      ...item,
      inputPreview:
        item.originalText.length > 140
          ? item.originalText.substring(0, 140) + '...'
          : item.originalText,
      summaryPreview:
        item.summary.length > 140
          ? item.summary.substring(0, 140) + '...'
          : item.summary,
    }));

    return NextResponse.json({
      items: formattedItems,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      dbConnected: true,
    });
  } catch (error) {
    console.warn('Prisma history query failed (PostgreSQL not connected or table not created):', error.message);
    return NextResponse.json({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 0,
      dbConnected: false,
      message: 'PostgreSQL database belum terhubung. Silakan konfigurasi DATABASE_URL di .env.',
    });
  }
}

export async function DELETE() {
  try {
    const deleteResult = await prisma.summary.deleteMany();
    return NextResponse.json({
      success: true,
      deletedCount: deleteResult.count,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal menghapus riwayat dari database.', detail: error.message },
      { status: 500 }
    );
  }
}
