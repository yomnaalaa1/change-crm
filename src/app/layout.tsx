import type { Metadata } from 'next';
import { DM_Sans, Outfit } from 'next/font/google';
import type { ReactNode } from 'react';

import { AcademyProvider } from '@/components/academy-provider';
import { getAcademy } from '@/lib/academy-server';

import './globals.css';

const dmSans = DM_Sans({
  variable: '--font-dm-sans',
  subsets: ['latin'],
  display: 'swap',
});

const outfit = Outfit({
  variable: '--font-outfit',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Change & X Fit CRM',
  description: 'Private sales CRM for Change Fitness Academy and X Fit.',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The server reads the saved academy, so the right colours show at once (no flash, no script).
  const academy = await getAcademy();
  return (
    <html
      lang="en"
      data-academy={academy}
      className={`${dmSans.variable} ${outfit.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <AcademyProvider>{children}</AcademyProvider>
      </body>
    </html>
  );
}
