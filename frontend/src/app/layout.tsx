'use client'

import { Inter, JetBrains_Mono } from 'next/font/google'
import { Provider } from 'react-redux'
import { store } from '@/store'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' })

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <head>
        <title>RouteIQ — Fleet Route Optimizer</title>
        <meta name="description" content="Real-time route cost optimizer for logistics fleets" />
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          crossOrigin=""
        />
      </head>
      <body className="bg-surface-900 text-white min-h-screen">
        <Provider store={store}>
          {children}
        </Provider>
      </body>
    </html>
  )
}
