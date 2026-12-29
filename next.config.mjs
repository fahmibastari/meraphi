// Server runtime (no static export): public pages are still prerendered as static HTML,
// while /internal and /api run on the server so secrets and authorization never reach the browser.
const nextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  experimental: { globalNotFound: true },
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  async headers() {
    const privateHeaders = [
      { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
    ];
    return [
      { source: '/internal/:path*', headers: privateHeaders },
      { source: '/api/internal/:path*', headers: privateHeaders },
      // Fonts never change under the same name. Pictures can, so they are refreshed in the background.
      { source: '/fonts/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/images/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      { source: '/api/public/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=60, s-maxage=300, stale-while-revalidate=600' }] },
    ];
  },
};
export default nextConfig;
