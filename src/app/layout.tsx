import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/layout/Header';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'MeatOS - Red Meat Procurement Intelligence',
  description: 'Real-time pricing intelligence for red meat procurement. Compare grid, saleyard, and direct channels across Australia.',
  keywords: ['meat procurement', 'cattle prices', 'lamb prices', 'grid pricing', 'saleyard', 'Australia'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <div className="relative flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">
            {children}
          </main>
          <footer className="border-t py-4">
            <div className="container flex items-center justify-between text-xs text-muted-foreground">
              <p>© 2024 MeatOS. Procurement Intelligence.</p>
              <p>
                Data refreshed every 4 hours. 
                <span className="ml-2 inline-flex items-center">
                  <span className="h-2 w-2 rounded-full bg-green-500 mr-1 animate-pulse" />
                  Demo Mode
                </span>
              </p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
