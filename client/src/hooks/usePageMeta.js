import { useEffect } from 'react';

export function usePageMeta({ title, description, path }) {
  useEffect(() => {
    if (title) {
      document.title = `${title} | BookBridge`;
    }
    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = description;
    }
    if (path) {
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = `${window.location.origin}${path}`;
    }
  }, [title, description, path]);
}
