import type { Metadata } from "next";
import { Manrope, Instrument_Sans, Red_Hat_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/providers/app-provider";
import { UiFeedbackProvider } from "@/components/providers/ui-feedback-provider";
import { ScrollToTop } from "@/components/layout/scroll-to-top";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["700", "800"],
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  weight: ["400", "500", "600", "700"],
});

const redHatMono = Red_Hat_Mono({
  subsets: ["latin"],
  variable: "--font-red-hat-mono",
  weight: ["500"],
});

export const metadata: Metadata = {
  title: "College Outliers — Learn. Practice. Grow.",
  description:
    "Discover new skills, solve exciting challenges, take interactive quizzes, and turn your learning journey into an achievement.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${manrope.variable} ${instrumentSans.variable} ${redHatMono.variable} bg-[#f4f6fa] text-[#15243b] antialiased`}
      >
        <UiFeedbackProvider>
          <ScrollToTop />
          <AppProvider>{children}</AppProvider>
        </UiFeedbackProvider>
      </body>
    </html>
  );
}
