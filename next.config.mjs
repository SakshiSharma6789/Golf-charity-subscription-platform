/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // Charity images can be hosted on multiple domains; we keep this permissive for the assignment.
    // In production, tighten this to the allowed set.
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
  },
};

export default nextConfig;

