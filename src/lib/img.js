// Products without a photo get a quiet placeholder instead of an empty src.
const PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 320"><rect width="400" height="320" fill="#ebe6d9"/>' +
      '<path d="M170 170h60M200 140v60" stroke="#b9b29f" stroke-width="3" stroke-linecap="round"/></svg>',
  );

// Unsplash photos are hotlinked with size/crop parameters so they load fast.
export function img(url, w = 600, h) {
  if (!url) return PLACEHOLDER;
  if (!url.includes('images.unsplash.com')) return url;
  const params = new URLSearchParams({ auto: 'format', fit: 'crop', w: String(w), q: '70' });
  if (h) params.set('h', String(h));
  return `${url.split('?')[0]}?${params}`;
}
