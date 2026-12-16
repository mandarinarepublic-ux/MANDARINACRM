// Mandi se instala aparte del CRM: su propio nombre, ícono y manifiesto.
export const metadata = {
  title: 'Mandi',
  description: 'La ayudante de la tienda Mandarina',
  manifest: '/manifest-mandi.json',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Mandi' },
  icons: {
    icon: [{ url: '/icons/mandi-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/icons/mandi-192.png', sizes: '192x192', type: 'image/png' }],
  },
}
export const viewport = { themeColor: '#1b1030', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function MandiLayout({ children }) { return children }
