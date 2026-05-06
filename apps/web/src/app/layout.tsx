export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>{children}</body>
       <link rel="manifest" href="/manifest.json" />
       <meta name="theme-color" content="#3b82f6" />
    </html>
  );
}