const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const summaries = await prisma.summary.findMany({
    take: 10,
    orderBy: { createdAt: 'desc' }
  });
  for (const s of summaries) {
    console.log('=== ID:', s.id, '| Type:', s.inputType, '| Date:', s.createdAt);
    console.log('Original word count:', s.originalWordCount, '| Sentences:', s.nSentences);
    console.log('Extracted indices:', s.extractedIndices, '| Extracted words:', s.extractedWordCount);
    console.log('Summary words:', s.summaryWordCount);
    console.log('Summary:', s.summary);
    console.log('Original text starts with:', JSON.stringify(s.originalText.slice(0, 120)));
    console.log('----------------------------------------------------');
  }
}
main().catch(console.error).finally(() => process.exit(0));

