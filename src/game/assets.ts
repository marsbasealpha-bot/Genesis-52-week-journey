export function assetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  const base =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.BASE_URL === 'string'
      ? import.meta.env.BASE_URL
      : '/';
  if (base === './' || base === '.') {
    return `./${clean}`;
  }
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${clean}`;
}
