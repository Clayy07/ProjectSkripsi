import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();
    const { url } = body;

    if (!url || !url.trim()) {
      return NextResponse.json(
        { error: 'URL berita wajib diisi.' },
        { status: 400 }
      );
    }

    const fastApiUrl = process.env.FASTAPI_URL || 'http://127.0.0.1:8000';

    try {
      const response = await fetch(`${fastApiUrl}/api/scrape`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        return NextResponse.json(
          { error: errData.detail || `Gagal mengambil berita: status ${response.status}` },
          { status: response.status }
        );
      }

      const data = await response.json();
      return NextResponse.json(data);
    } catch (fetchErr) {
      return NextResponse.json(
        {
          error:
            'Backend AI (FastAPI di port 8000) belum berjalan atau tidak merespons. Pastikan backend sudah dinyalakan.',
          technicalDetail: fetchErr.message,
        },
        { status: 503 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      { error: 'Terjadi kesalahan server: ' + error.message },
      { status: 500 }
    );
  }
}
