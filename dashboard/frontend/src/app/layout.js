import "./globals.css";

export const metadata = {
  title: "Hybrid Text Summarization — TextRank + mT5-base (LoRA)",
  description:
    "Dashboard Peringkasan Berita Otomatis Bahasa Indonesia berbasis Model Hybrid: TextRank + IndoSBERT (Ekstraktif) dan mT5-base + LoRA (Abstraktif).",
  keywords: [
    "Text Summarization",
    "NLP",
    "Bahasa Indonesia",
    "mT5",
    "LoRA",
    "TextRank",
    "IndoSBERT",
    "Liputan6",
  ],
  authors: [{ name: "Clay Justin Wowor", url: "https://github.com" }],
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className="dark antialiased">
      <head>
        <meta name="theme-color" content="#0a0a0f" />
      </head>
      <body className="min-h-screen font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
