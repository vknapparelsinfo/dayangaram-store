export interface StaticPublicRoute {
  path: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  type: 'website' | 'product';
  breadcrumb: ReadonlyArray<{ name: string; path: string }>;
}

export const STATIC_PUBLIC_ROUTES: ReadonlyArray<StaticPublicRoute>;

export function normalizeSiteOrigin(raw?: string): string;

export function generateSeoArtifacts(params: {
  distDir: string;
  siteOriginRaw?: string;
}): {
  origin: string;
  routesWritten: number;
  sitemapGenerated: boolean;
};
