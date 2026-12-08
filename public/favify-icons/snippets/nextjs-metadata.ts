import type { Metadata, Viewport } from 'next';

export const viewport: Viewport = {
  themeColor: '#fa423a',
};

export const metadata: Metadata = {
  title: 'Tilu Info',
  description: 'Adaptive Kiosk Display System',
  manifest: '/assets/site.webmanifest',
  appleWebApp: {
    title: 'Tilu Info',
  },
  icons: {
    icon: [
      { url: '/assets/favicon.ico', sizes: '48x48' },
      { url: '/assets/favicon.svg', type: 'image/svg+xml' },
      { url: '/assets/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/assets/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/assets/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};