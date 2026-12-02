/** @type {import('next').NextConfig} */
export default {
  output: process.env.VERCEL ? undefined : 'standalone',
  experimental: { serverComponentsExternalPackages: ['pg', 'bcryptjs'] },
};
