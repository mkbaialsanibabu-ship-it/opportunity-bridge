import type { Metadata } from "next";
import "./globals.css";
import LanguageSwitcher from "@/app/components/LanguageSwitcher";

export const metadata: Metadata = {
  title: "Opportunity Bridge | Find Your Next Opportunity",
  description: "Discover verified scholarships, grants, jobs, free training and business support opportunities.",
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
