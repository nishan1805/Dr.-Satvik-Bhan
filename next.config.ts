import type { NextConfig } from "next";

const supabaseUrl = process.env.SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    // Pictures come from Supabase Storage and, for videos, from YouTube's thumbnail host.
    remotePatterns: [
      new URL("https://i.ytimg.com/vi/**"),
      ...(supabaseUrl ? [new URL(`${supabaseUrl}/storage/v1/object/public/**`)] : []),
    ],
  },
};

export default nextConfig;
