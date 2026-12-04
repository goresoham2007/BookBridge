import { AppError } from '../utils/AppError.js';

function cleanIsbn(raw) {
  return String(raw || '').replace(/[-\s]/g, '').trim();
}

async function fetchFromOpenLibraryByIsbn(isbn) {
  const url = `https://openlibrary.org/api/books?bibkeys=ISBN:${encodeURIComponent(isbn)}&format=json&jscmd=data`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return null;
  const data = await res.json();
  const entry = data[`ISBN:${isbn}`];
  if (!entry) return null;

  return {
    title: entry.title || '',
    author: Array.isArray(entry.authors) ? entry.authors.map((a) => a.name).join(', ') : '',
    isbn,
    publisher: Array.isArray(entry.publishers) ? entry.publishers[0]?.name || '' : '',
    edition: entry.publish_date ? `${entry.publish_date}` : '',
    description: typeof entry.notes === 'string' ? entry.notes : '',
    coverUrl: entry.cover?.large || entry.cover?.medium || `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`,
    source: 'OPEN_LIBRARY',
  };
}

async function fetchFromGoogleBooks(queryParam) {
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(queryParam)}&maxResults=5`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data.items)) return [];

  return data.items.map((item) => {
    const info = item.volumeInfo || {};
    const identifiers = info.industryIdentifiers || [];
    const isbn13 = identifiers.find((id) => id.type === 'ISBN_13')?.identifier;
    const isbn10 = identifiers.find((id) => id.type === 'ISBN_10')?.identifier;
    const rawThumb = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '';
    const coverUrl = rawThumb ? rawThumb.replace('http://', 'https://') : '';

    return {
      title: info.title || '',
      author: Array.isArray(info.authors) ? info.authors.join(', ') : '',
      isbn: isbn13 || isbn10 || '',
      publisher: info.publisher || '',
      edition: info.publishedDate || '',
      language: info.language === 'hi' ? 'Hindi' : info.language === 'mr' ? 'Marathi' : 'English',
      description: info.description || '',
      coverUrl,
      source: 'GOOGLE_BOOKS',
    };
  });
}

async function fetchFromOpenLibrarySearch(titleQuery) {
  const url = `https://openlibrary.org/search.json?title=${encodeURIComponent(titleQuery)}&limit=5`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data.docs)) return [];

  return data.docs.map((doc) => {
    const isbn = Array.isArray(doc.isbn) ? doc.isbn[0] || '' : '';
    const coverUrl = doc.cover_i
      ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
      : isbn
      ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`
      : '';

    return {
      title: doc.title || '',
      author: Array.isArray(doc.author_name) ? doc.author_name.join(', ') : '',
      isbn,
      publisher: Array.isArray(doc.publisher) ? doc.publisher[0] || '' : '',
      edition: doc.first_publish_year ? String(doc.first_publish_year) : '',
      language: 'English',
      description: '',
      coverUrl,
      source: 'OPEN_LIBRARY',
    };
  });
}

export async function lookupBookMetadata({ isbn, title }) {
  const normalizedIsbn = cleanIsbn(isbn);

  if (!normalizedIsbn && (!title || title.trim().length < 2)) {
    throw new AppError('Provide an ISBN or at least 2 characters of a book title', 400, 'LOOKUP_QUERY_REQUIRED');
  }

  if (normalizedIsbn) {
    const olResult = await fetchFromOpenLibraryByIsbn(normalizedIsbn).catch(() => null);
    if (olResult && olResult.title) {
      return [olResult];
    }
    const gbResults = await fetchFromGoogleBooks(`isbn:${normalizedIsbn}`).catch(() => []);
    if (gbResults.length > 0) {
      return gbResults;
    }
    return [];
  }

  const [olList, gbList] = await Promise.all([
    fetchFromOpenLibrarySearch(title.trim()).catch(() => []),
    fetchFromGoogleBooks(`intitle:${title.trim()}`).catch(() => []),
  ]);

  const combined = [...olList, ...gbList].filter((item) => item.title);
  return combined.slice(0, 6);
}
