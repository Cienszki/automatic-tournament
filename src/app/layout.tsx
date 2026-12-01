import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { GeistSans } from 'geist/font/sans';
import { NextIntlClientProvider } from 'next-intl';
import './globals.css';
import { siteUrl } from '@/platform/origins';
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from '@/context/AuthContext';
import { TimeProvider } from '@/context/TimeContext';
import { TournamentProvider } from '@/context/TournamentContext';
import { neonBines, logik, logikExtendedBold, logikWideBlack, logikExtended8, logik3, logik4 } from '@/app/fonts';
import { defaultLocale } from '@/i18n/config';

// Served from our own files, not next/font/google, so a build downloads nothing (WP-03). The
// files are public/fonts/space-mono cut to Latin and Latin Extended, which covers Polish.
const spaceMono = localFont({
  src: [
    { path: './fonts/space-mono/SpaceMono-Regular.woff2', weight: '400', style: 'normal' },
    { path: './fonts/space-mono/SpaceMono-Bold.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-space-mono',
  display: 'swap',
  // No font is preloaded on every page: a browser downloads a family only when text uses it.
  preload: false,
  fallback: ['ui-monospace', 'monospace'],
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: 'dota2inhouse.pl - Polskie Turnieje Dota 2',
    template: '%s | dota2inhouse.pl',
  },
  description: 'Platforma dla polskiej społeczności Dota 2 - turnieje, ligi i wydarzenia esportowe',
  openGraph: {
    type: 'website',
    siteName: 'dota2inhouse.pl',
    title: 'dota2inhouse.pl - Polskie Turnieje Dota 2',
    description: 'Platforma dla polskiej społeczności Dota 2 - turnieje, ligi i wydarzenia esportowe',
    url: siteUrl(),
    images: [
      {
        url: '/logos/pd2ih/pd2ih-logo.png',
        width: 512,
        height: 512,
        alt: 'PD2IH – Polish Dota 2 Inhouse',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'dota2inhouse.pl - Polskie Turnieje Dota 2',
    description: 'Platforma dla polskiej społeczności Dota 2 - turnieje, ligi i wydarzenia esportowe',
    images: ['/logos/pd2ih/pd2ih-logo.png'],
  },
};

// The root layout serves every address, so it reads no cookie, no header and no tournament: pages
// below it stay static. A tournament's language, theme and fonts are set by its own layout
// (src/app/[tournamentSlug]/layout.tsx); outside a tournament the platform's default language
// applies. The client gets only the messages its root components use (the error page's); the
// old pages get the rest from their own layout.
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { errorPages } = (await import(`../../messages/${defaultLocale}.json`)).default;
  return (
    <html lang={defaultLocale} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://firebasestorage.googleapis.com" />
      </head>
      <body
        className={`${spaceMono.variable} ${neonBines.variable} ${logik.variable} ${logikExtendedBold.variable} ${logikWideBlack.variable} ${logikExtended8.variable} ${logik3.variable} ${logik4.variable} ${GeistSans.variable} antialiased font-sans`}
        suppressHydrationWarning={true}
      >
        <NextIntlClientProvider locale={defaultLocale} messages={{ errorPages: { error: errorPages.error } }}>
          <AuthProvider>
            <TournamentProvider>
              <TimeProvider>
                {children}
                <Toaster />
              </TimeProvider>
            </TournamentProvider>
          </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
