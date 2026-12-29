import ReturnScript from'./return-script';
export default function RootDocument({locale,children}){return <html lang={locale}><head><link rel="preload" href="/fonts/BarlowCondensed-Bold.ttf" as="font" type="font/ttf" crossOrigin="anonymous"/><ReturnScript/></head><body suppressHydrationWarning>{children}</body></html>;}
