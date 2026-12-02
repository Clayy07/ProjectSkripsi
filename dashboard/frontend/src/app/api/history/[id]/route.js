import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const summary = await prisma.summary.findUnique({
      where: { id },
    });

    if (!summary) {
      return NextResponse.json(
        { error: 'Ringkasan tidak ditemukan.' },
        { status: 404 }
      );
    }

    return NextResponse.json(summary);
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal mengambil detail ringkasan.', detail: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    await prisma.summary.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal menghapus ringkasan.', detail: error.message },
      { status: 500 }
    );
  }
}
