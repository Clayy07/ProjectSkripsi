import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(request) {
  try {
    const body = await request.json();
    const { input_type, content } = body;

    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: 'Konten atau URL berita wajib diisi.' },
        { status: 400 }
      );
    }

    const fastApiUrl = process.env.FASTAPI_URL || 'http://127.0.0.1:8000';

    // 1. Panggil FastAPI AI Inference Service
    let aiResponse;
    try {
      const response = await fetch(`${fastApiUrl}/api/summarize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input_type, content: content.trim() }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        return NextResponse.json(
          { error: errData.detail || `AI Server Error: status ${response.status}` },
          { status: response.status }
        );
      }

      aiResponse = await response.json();
    } catch (fetchErr) {
      return NextResponse.json(
        {
          error:
            'Gagal terhubung ke AI Inference Backend (FastAPI). Pastikan server FastAPI sedang berjalan di port 8000.',
          technicalDetail: fetchErr.message,
        },
        { status: 503 }
      );
    }

    // 2. Simpan ke PostgreSQL menggunakan Prisma ORM
    let savedToDb = false;
    let recordId = aiResponse.id;

    try {
      const savedRecord = await prisma.summary.create({
        data: {
          inputType: aiResponse.input_type || 'text',
          sourceUrl: aiResponse.source_url || null,
          originalText: aiResponse.original_text,
          originalWordCount: aiResponse.original_word_count,
          cleanedText: aiResponse.cleaned_text,
          nSentences: aiResponse.n_sentences,
          sentences: aiResponse.sentences,
          extractedText: aiResponse.extracted_text,
          extractedWordCount: aiResponse.extracted_word_count,
          extractedIndices: aiResponse.extracted_indices,
          extractedScores: aiResponse.extracted_scores,
          extractionTime: aiResponse.extraction_time,
          summary: aiResponse.summary,
          summaryWordCount: aiResponse.summary_word_count,
          abstractionTime: aiResponse.abstraction_time,
          compressionRatio: aiResponse.compression_ratio,
          totalTime: aiResponse.total_time,
        },
      });
      savedToDb = true;
      recordId = savedRecord.id;
    } catch (dbErr) {
      console.warn('PostgreSQL save warning (database might not be connected yet):', dbErr.message);
      // Tetap lanjutkan dan kirim hasil ke frontend agar UI tidak error jika user belum pasang database URL
    }

    return NextResponse.json({
      ...aiResponse,
      id: recordId,
      savedToDb,
    });
  } catch (error) {
    console.error('API summarize route error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan internal server.', detail: error.message },
      { status: 500 }
    );
  }
}
