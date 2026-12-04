import { useEffect, useMemo, useState } from 'react';
import { Sparkles, Upload, X, Loader2, Search, BookOpen } from 'lucide-react';
import { booksApi } from '../../api/books.api';
import { userApi } from '../../api/auth.api';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../api/client';
import LocationPickerMap from '../map/LocationPickerMap';

export default function BookForm({ initialBook = null, defaultCity = '', onSuccess }) {
  const toast = useToast();
  const isEditing = Boolean(initialBook);

  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResults, setLookupResults] = useState([]);
  const [lookingUp, setLookingUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [existingImages, setExistingImages] = useState(initialBook?.images || []);
  const [removedImageIds, setRemovedImageIds] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [autofillCover, setAutofillCover] = useState(null);

  const [form, setForm] = useState({
    title: initialBook?.title || '',
    author: initialBook?.author || '',
    isbn: initialBook?.isbn || '',
    publisher: initialBook?.publisher || '',
    edition: initialBook?.edition || '',
    description: initialBook?.description || '',
    categoryId: initialBook?.categoryId || '',
    subjectId: initialBook?.subjectId || '',
    classOrSemester: initialBook?.classOrSemester || '',
    boardOrUniversity: initialBook?.boardOrUniversity || '',
    language: initialBook?.language || 'English',
    condition: initialBook?.condition || 'GOOD',
    listingType: initialBook?.listingType || 'SINGLE',
    quantity: initialBook?.quantity || 1,
    bulkDetails: initialBook?.bulkDetails || '',
    handoverMode: initialBook?.handoverMode || 'ANY',
    city: initialBook?.city || defaultCity || '',
    area: initialBook?.area || '',
    pincode: initialBook?.pincode || '',
    latitude: initialBook?.latitude ?? null,
    longitude: initialBook?.longitude ?? null,
  });

  useEffect(() => {
    booksApi
      .getCategories()
      .then((res) => {
        const list = res.data?.categories || [];
        setCategories(list);
        if (!form.categoryId && list.length > 0) {
          setForm((prev) => ({ ...prev, categoryId: list[0].id }));
        }
      })
      .catch(() => {});

    userApi
      .getLocations()
      .then((res) => setLocations(res.data?.locations || []))
      .catch(() => {});
  }, []);

  const availableSubjects = useMemo(() => {
    const selectedCat = categories.find((c) => c.id === form.categoryId);
    return selectedCat?.subjects || [];
  }, [categories, form.categoryId]);

  const filePreviews = useMemo(
    () =>
      selectedFiles.map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    [selectedFiles]
  );

  useEffect(() => {
    return () => {
      filePreviews.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [filePreviews]);

  const totalPhotoCount = existingImages.length + selectedFiles.length + (autofillCover ? 1 : 0);

  const handleLookup = async () => {
    const query = lookupQuery.trim();
    if (query.length < 2) {
      toast.error('Enter an ISBN or at least 2 characters of a book title');
      return;
    }

    const cleanedIsbn = query.replace(/[-\s]/g, '');
    const isIsbn = /^(97[89])?\d{9}[\dXx]$/.test(cleanedIsbn);

    setLookingUp(true);
    try {
      const res = await booksApi.lookupMetadata(isIsbn ? { isbn: cleanedIsbn } : { title: query });
      const items = res.data?.results || [];
      setLookupResults(items);
      if (items.length === 0) {
        toast.info('No matches found from Open Library or Google Books. Fill in details manually.');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLookingUp(false);
    }
  };

  const applyLookupItem = (item) => {
    setForm((prev) => ({
      ...prev,
      title: item.title || prev.title,
      author: item.author || prev.author,
      isbn: item.isbn || prev.isbn,
      publisher: item.publisher || prev.publisher,
      edition: item.edition || prev.edition,
      language: item.language || prev.language,
      description: item.description ? item.description.slice(0, 1500) : prev.description,
    }));
    if (item.coverUrl && !isEditing && existingImages.length + selectedFiles.length < 5) {
      setAutofillCover({
        url: item.coverUrl,
        source: item.source === 'GOOGLE_BOOKS' ? 'GOOGLE_BOOKS' : 'OPEN_LIBRARY',
      });
    }
    setLookupResults([]);
    toast.success('Book details autofilled!');
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const slotsLeft = 5 - (existingImages.length + selectedFiles.length);
    if (slotsLeft <= 0) {
      toast.error('Maximum 5 photos allowed per listing');
      return;
    }

    const accepted = files.slice(0, slotsLeft).filter((f) => {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
        toast.error(`${f.name}: Only JPEG, PNG, or WEBP allowed`);
        return false;
      }
      if (f.size > 5 * 1024 * 1024) {
        toast.error(`${f.name}: Exceeds 5 MB size limit`);
        return false;
      }
      return true;
    });

    setSelectedFiles((prev) => [...prev, ...accepted]);
    e.target.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.title.trim().length < 2) {
      toast.error('Book title is required');
      return;
    }
    if (form.author.trim().length < 2) {
      toast.error('Author name is required');
      return;
    }
    if (!form.categoryId) {
      toast.error('Please select a category');
      return;
    }
    if (form.city.trim().length < 2) {
      toast.error('Pickup city is required');
      return;
    }

    const fd = new FormData();
    Object.entries(form).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        fd.append(key, String(val));
      }
    });

    selectedFiles.forEach((file) => {
      fd.append('photos', file);
    });

    if (isEditing && removedImageIds.length > 0) {
      fd.append('removeImageIds', JSON.stringify(removedImageIds));
    }

    if (!isEditing && autofillCover?.url && existingImages.length + selectedFiles.length < 5) {
      fd.append('autofillCoverUrl', autofillCover.url);
      fd.append('autofillCoverSource', autofillCover.source);
    }

    setSubmitting(true);
    try {
      const res = isEditing
        ? await booksApi.updateBook(initialBook.id, fd)
        : await booksApi.createBook(fd);
      toast.success(res.message || 'Listing saved!');
      onSuccess?.(res.data.book);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {!isEditing && (
        <div className="rounded-card bg-brand-purple-soft/60 border border-brand-purple/25 p-5">
          <div className="flex items-center gap-2 text-brand-purple-deep mb-2">
            <Sparkles className="h-4 w-4" />
            <h2 className="text-sm font-extrabold">Quick ISBN or Title Autofill</h2>
          </div>
          <p className="text-xs font-semibold text-brand-muted mb-3">
            Fetch title, author, publisher, and cover automatically via Open Library or Google Books.
          </p>
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="h-4 w-4 text-brand-muted absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleLookup();
                  }
                }}
                placeholder="Enter ISBN (e.g. 9780262033848) or book title..."
                className="w-full rounded-pill border border-brand-border bg-white pl-10 pr-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-purple"
              />
            </div>
            <button
              type="button"
              onClick={handleLookup}
              disabled={lookingUp}
              className="rounded-pill bg-brand-purple hover:bg-brand-purple-deep text-white font-bold px-5 py-2.5 text-sm inline-flex items-center gap-2 disabled:opacity-60"
            >
              {lookingUp && <Loader2 className="h-4 w-4 animate-spin" />}
              Autofill
            </button>
          </div>

          {lookupResults.length > 0 && (
            <div className="mt-4 grid sm:grid-cols-2 gap-3">
              {lookupResults.map((item, idx) => (
                <button
                  key={`${item.isbn || item.title}-${idx}`}
                  type="button"
                  onClick={() => applyLookupItem(item)}
                  className="flex items-center gap-3 rounded-2xl bg-white border border-brand-border p-3 text-left hover:border-brand-purple transition shadow-card"
                >
                  {item.coverUrl ? (
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      className="h-16 w-12 rounded-lg object-cover bg-brand-panel shrink-0"
                    />
                  ) : (
                    <div className="h-16 w-12 rounded-lg bg-brand-panel flex items-center justify-center shrink-0">
                      <BookOpen className="h-5 w-5 text-brand-muted" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-brand-ink truncate">{item.title}</p>
                    <p className="text-xs font-semibold text-brand-muted truncate">
                      {item.author || 'Unknown author'}
                    </p>
                    <p className="text-[11px] font-bold text-brand-purple-deep mt-0.5">
                      {item.source === 'GOOGLE_BOOKS' ? 'Google Books' : 'Open Library'}
                      {item.isbn ? ` • ${item.isbn}` : ''}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="rounded-card bg-white border border-brand-border p-6 shadow-card space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Book Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Concepts of Physics Vol. 1"
              className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Author *
            </label>
            <input
              type="text"
              required
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
              placeholder="H.C. Verma"
              className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Category *
            </label>
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value, subjectId: '' })}
              className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Subject
            </label>
            <select
              value={form.subjectId}
              onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
            >
              <option value="">Optional subject</option>
              {availableSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Class / Semester
            </label>
            <input
              type="text"
              value={form.classOrSemester}
              onChange={(e) => setForm({ ...form, classOrSemester: e.target.value })}
              placeholder="Class 12, Semester 3, UPSC..."
              className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Board / University
            </label>
            <input
              type="text"
              value={form.boardOrUniversity}
              onChange={(e) => setForm({ ...form, boardOrUniversity: e.target.value })}
              placeholder="CBSE, NCERT, SPPU, Mumbai Univ..."
              className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-brand-muted mb-1">ISBN</label>
              <input
                type="text"
                value={form.isbn}
                onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                placeholder="978..."
                className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                Edition
              </label>
              <input
                type="text"
                value={form.edition}
                onChange={(e) => setForm({ ...form, edition: e.target.value })}
                placeholder="3rd Edition"
                className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                Language
              </label>
              <input
                type="text"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                Condition
              </label>
              <select
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
                className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
              >
                <option value="NEW">New / Like New</option>
                <option value="GOOD">Good</option>
                <option value="FAIR">Fair (Readable)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                Listing Type
              </label>
              <select
                value={form.listingType}
                onChange={(e) => setForm({ ...form, listingType: e.target.value })}
                className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
              >
                <option value="SINGLE">Single Book</option>
                <option value="BULK">Bulk Bundle (1 Listing)</option>
                <option value="DIGITAL_NOTES">eBook / Study Notes</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                Quantity
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Handover Mode
            </label>
            <select
              value={form.handoverMode}
              onChange={(e) => setForm({ ...form, handoverMode: e.target.value })}
              className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
            >
              <option value="ANY">Any (Pickup / Meetup / Courier)</option>
              <option value="PICKUP">Donor Pickup</option>
              <option value="MEETUP">Public Meetup</option>
              <option value="COURIER">Courier / Post</option>
            </select>
          </div>
        </div>

        {form.listingType === 'BULK' && (
          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Bulk Bundle Contents
            </label>
            <textarea
              rows={2}
              value={form.bulkDetails}
              onChange={(e) => setForm({ ...form, bulkDetails: e.target.value })}
              placeholder="List the titles/subjects included in this bulk bundle..."
              className="w-full rounded-card border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
            />
          </div>
        )}

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Pickup City *
            </label>
            <input
              list="bb-donate-cities"
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="Pune"
              className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
            />
            <datalist id="bb-donate-cities">
              {locations.map((loc) => (
                <option key={loc.id} value={loc.city} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Area / Locality
            </label>
            <input
              type="text"
              value={form.area}
              onChange={(e) => setForm({ ...form, area: e.target.value })}
              placeholder="Kothrud"
              className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Pincode
            </label>
            <input
              type="text"
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              placeholder="411038"
              className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
            />
          </div>
        </div>

        <LocationPickerMap
          latitude={form.latitude}
          longitude={form.longitude}
          onSelectLocation={(loc) =>
            setForm((prev) => ({
              ...prev,
              latitude: loc.latitude ?? prev.latitude,
              longitude: loc.longitude ?? prev.longitude,
              city: loc.city || prev.city,
              area: loc.area || prev.area,
              pincode: loc.pincode || prev.pincode,
            }))
          }
        />

        <div>
          <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
            Description & Notes
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Mention markings, included solution manuals, or preferred pickup times..."
            className="w-full rounded-card border border-brand-border bg-brand-shell px-4 py-3 text-sm font-semibold"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold uppercase text-brand-muted">
              Book Photos ({totalPhotoCount}/5)
            </label>
            <span className="text-[11px] font-semibold text-brand-muted">
              JPEG, PNG, WEBP up to 5 MB each
            </span>
          </div>

          <div className="flex flex-wrap gap-3">
            {existingImages.map((img) => (
              <div key={img.id} className="relative h-24 w-20 rounded-2xl overflow-hidden border border-brand-border">
                <img src={img.url} alt="Book" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    setExistingImages((prev) => prev.filter((item) => item.id !== img.id));
                    setRemovedImageIds((prev) => [...prev, img.id]);
                  }}
                  aria-label="Remove existing image"
                  className="absolute top-1 right-1 h-5 w-5 rounded-full bg-brand-ink/80 text-white flex items-center justify-center"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}

            {filePreviews.map((item, idx) => (
              <div key={item.previewUrl} className="relative h-24 w-20 rounded-2xl overflow-hidden border border-brand-border">
                <img src={item.previewUrl} alt="Selected upload" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() =>
                    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))
                  }
                  aria-label="Remove selected image"
                  className="absolute top-1 right-1 h-5 w-5 rounded-full bg-brand-ink/80 text-white flex items-center justify-center"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}

            {autofillCover && (
              <div className="relative h-24 w-20 rounded-2xl overflow-hidden border-2 border-brand-purple">
                <img src={autofillCover.url} alt="Autofill cover" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setAutofillCover(null)}
                  aria-label="Remove autofill cover"
                  className="absolute top-1 right-1 h-5 w-5 rounded-full bg-brand-ink/80 text-white flex items-center justify-center"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}

            {existingImages.length + selectedFiles.length < 5 && (
              <label className="h-24 w-28 rounded-2xl border-2 border-dashed border-brand-border bg-brand-shell hover:border-brand-coral flex flex-col items-center justify-center gap-1 cursor-pointer text-xs font-bold text-brand-muted">
                <Upload className="h-4 w-4 text-brand-coral" />
                <span>Add Photos</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileSelect}
                  className="sr-only"
                />
              </label>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-pill bg-brand-coral hover:bg-brand-coral-hover text-white font-bold px-8 py-3 text-sm inline-flex items-center gap-2 disabled:opacity-60 shadow-card"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Saving...' : isEditing ? 'Update Donation' : 'Publish Book Donation'}
        </button>
      </div>
    </form>
  );
}
