import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartContext";
import { UiFeedbackProvider } from "@/components/UiFeedbackProvider";
import { Navbar } from "@/components/Navbar";
import { AiShoppingAssistant } from "@/components/AiShoppingAssistant";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NexoMarket AI | Marketplace Multi-Vendedor",
  description:
    "E-commerce tipo Amazon con recomendaciones IA, AWS Bedrock, RDS y EC2",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={inter.variable}>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased selection:bg-amber-200 selection:text-slate-900"
      >
        <UiFeedbackProvider>
          <CartProvider>
            <Suspense
              fallback={
                <header className="sticky top-0 z-50 h-14 border-b border-slate-800/80 bg-slate-950/95" />
              }
            >
              <Navbar />
            </Suspense>
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
              {children}
            </main>
            <AiShoppingAssistant />
          </CartProvider>
        </UiFeedbackProvider>
      </body>
    </html>
  );
}
