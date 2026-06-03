import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FindYourNote',
  description: 'Vocal analysis and chord discovery for singers and musicians.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
