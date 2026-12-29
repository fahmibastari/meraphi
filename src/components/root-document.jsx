import ReturnScript from'./return-script';
export default function RootDocument({locale,children}){return <html lang={locale}><head><link rel="preload" href="/fonts/BarlowCondensed-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/><ReturnScript/></head><body suppressHydrationWarning>{children}</body></html>;}
