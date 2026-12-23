import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Source_Serif_4 } from "next/font/google";
import { BodloAssistantWidget } from "@/components/chat/BodloAssistantWidget";
import { ConditionalFooter } from "@/components/layout/ConditionalFooter";
import { ConditionalNavbar } from "@/components/layout/ConditionalNavbar";
import { PaperCanvasBackground } from "@/components/layout/PaperCanvasBackground";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const sourceSerif4 = Source_Serif_4({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-source-serif-4",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: {
    default: "Bodlo — Community Marketplace for Pre-Owned Goods",
    template: "%s | Bodlo",
  },
  description:
    "Buy and sell verified pre-owned goods safely within your community on Bodlo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${sourceSerif4.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-transparent text-foreground font-sans antialiased">
        <AppProviders>
          <PaperCanvasBackground />
          <ConditionalNavbar />
          <main className="flex-1">{children}</main>
          <ConditionalFooter />
          <BodloAssistantWidget />
        </AppProviders>
      </body>
    </html>
  );
}
