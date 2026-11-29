import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  reactCompiler: true,
  transpilePackages: ["@merid/application", "@merid/domain", "@merid/infrastructure"],
  outputFileTracingIncludes: { "/**": ["./public/data/**"] },
};

export default withNextIntl(nextConfig);
