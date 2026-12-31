import type { Metadata } from 'next';
import { Cormorant_Garamond } from 'next/font/google';
import '@/styles/brand.scss';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Soraia — Quiet Objects for the Modern Table',
  description:
    'Small-batch architectural stoneware and sculptural tableware crafted for contemporary homes and dining rooms.',
};

export default function BrandLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className={`soraia-root ${cormorant.variable}`}>{children}</div>;
}
