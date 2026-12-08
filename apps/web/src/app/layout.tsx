import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ဥပမာ (Upama)",
  description: "Myanmar Language Q&A Chatbot with RAG",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="my">
      <body>{children}</body>
    </html>
  );
}