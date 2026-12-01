const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function sitePath(path: string): string {
  if (
    !base ||
    typeof path !== 'string' ||
    !path.startsWith('/') ||
    path.startsWith('//') ||
    path === base ||
    path.startsWith(base + '/')
  ) {
    return path;
  }

  return base + path;
}

export function routePath(path: string): string {
  return base && (path === base || path.startsWith(base + '/'))
    ? path.slice(base.length) || '/'
    : path;
}
