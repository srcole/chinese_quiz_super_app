import type { Metadata } from "next";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n";
export const metadata: Metadata = {
  title: "字里 · Chinese study",
  description:
    "A personal Chinese study room. Vocabulary, tones, grammar, and listening.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
