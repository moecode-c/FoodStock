// Unsplash photos are hotlinked with size/crop parameters so they load fast.
export function img(url, w = 600, h) {
  if (!url) return '';
  if (!url.includes('images.unsplash.com')) return url;
  const params = new URLSearchParams({ auto: 'format', fit: 'crop', w: String(w), q: '70' });
  if (h) params.set('h', String(h));
  return `${url}?${params}`;
}
