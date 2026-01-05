import type { Metadata } from 'next'
import { Inter, Space_Grotesk } from 'next/font/google'
import './globals.css'

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-geist',
  display: 'swap',
})

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-cabinet',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'DosPing - Appointment Scheduling with Automated Reminders',
  description: 'Simple, reliable appointment scheduling with automatic SMS confirmations and reminders in English and Spanish.',
  keywords: ['appointment scheduling', 'SMS reminders', 'booking system', 'automated reminders', 'bilingual'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="antialiased min-h-screen bg-white">
        {children}
      </body>
    </html>
  )
}

