import type { Metadata } from "next";
import "./globals.css";
import LanguageSwitcher from "@/app/components/LanguageSwitcher";

export const metadata: Metadata = {
  title: "NEXTCHANCE | Your Future. Your Opportunity.",
  description: "Find scholarships, grants, jobs, free training and business support opportunities in one place.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <LanguageSwitcher />
        {children}
      </body>
    </html>
  );
}
