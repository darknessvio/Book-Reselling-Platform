import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api, authConfig, errorMessage, imageUrl } from '../api';

const CONDITIONS = ['New', 'Like New', 'Good', 'Acceptable'];
const PAGE_SIZE = 12;

function getBookSummary(book) {
  if (!book) return '';
  if (book.description && String(book.description).trim()) {
    return String(book.description).trim();
  }
  const title = book.title || 'This book';
  return `${title}: no description provided for this listing.`;
}

function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const pages = new Set([1, totalPages, currentPage, currentPage - 1, currentPage + 1]);
  return Array.from(pages)
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);
}

export default function Books() {
  const { token, user, refreshCart, onAuthExpired } = useOutletContext();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedCondition, setSelectedCondition] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBooks, setTotalBooks] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hoveredId, setHoveredId] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);
  const [copiedIsbn, setCopiedIsbn] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [bookActionError, setBookActionError] = useState('');

  const hasActiveFilters = Boolean(
    search.trim() || selectedCategory || selectedCondition || sort !== 'newest'
  );

  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setSelectedCategory('');
    setSelectedCondition('');
    setSort('newest');
    setPage(1);
  };

  const handleCopyIsbn = async (isbn) => {
    if (!isbn) return;
    try {
      await navigator.clipboard.writeText(String(isbn));
      setCopiedIsbn(true);
      setTimeout(() => setCopiedIsbn(false), 2000);
    } catch {
      setCopiedIsbn(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setCopiedIsbn(false);
    if (!selectedBook) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedBook(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedBook]);

  useEffect(() => {
    if (!token) return;
    api.get('/books/categories', authConfig(token))
      .then((res) => setCategories(Array.isArray(res.data) ? res.data : []))
      .catch((err) => {
        if (err.response?.status === 401) onAuthExpired();
        else setError(errorMessage(err));
      });
  }, [token, onAuthExpired]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    setError('');

    const params = { sort, page: selectedCondition ? 1 : page };
    if (debouncedSearch) params.search = debouncedSearch;
    if (selectedCategory) params.category_id = selectedCategory;
    const loadBooks = async () => {
      try {
        const { data } = await api.get('/books', { params, ...authConfig(token) });
        let results = data.items || [];
        if (selectedCondition && data.pages > 1) {
          const otherPages = await Promise.all(
            Array.from({ length: data.pages - 1 }, (_, index) =>
              api.get('/books', {
                params: { ...params, page: index + 2 },
                ...authConfig(token),
              })
            )
          );
          results = results.concat(...otherPages.map((response) => response.data.items || []));
        }
        const filteredItems = selectedCondition
          ? results.filter((item) => item.book_condition === selectedCondition)
          : results;
        const filteredPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
        if (!active) return;
        setBooks(selectedCondition
          ? filteredItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
          : filteredItems);
        setTotalPages(selectedCondition ? filteredPages : (data.pages || 1));
        setTotalBooks(selectedCondition ? filteredItems.length : (data.total ?? filteredItems.length));
      } catch (err) {
        if (!active) return;
        if (err.response?.status === 401) onAuthExpired();
        else setError(errorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadBooks();
    return () => { active = false; };
  }, [token, debouncedSearch, selectedCategory, selectedCondition, sort, page, onAuthExpired]);

  const pageNumbers = getPageNumbers(page, totalPages);
  const startIndex = books.length > 0 ? (page - 1) * PAGE_SIZE + 1 : 0;
  const endIndex = books.length > 0 ? startIndex + books.length - 1 : 0;

  const openBook = async (book) => {
    setSelectedBook(book);
    setDetailsLoading(true);
    setBookActionError('');
    try {
      const { data } = await api.get(`/books/${book.id}`, authConfig(token));
      setSelectedBook(data);
    } catch (err) {
      if (err.response?.status === 401) onAuthExpired();
      else {
        setBookActionError(errorMessage(err));
        if (err.response?.status === 404) setSelectedBook({ ...book, status: 'Sold' });
      }
    } finally {
      setDetailsLoading(false);
    }
  };

  const addSelectedBookToCart = async () => {
    if (!selectedBook) return;
    setAddingToCart(true);
    setBookActionError('');
    try {
      await api.post('/cart', { book_id: selectedBook.id }, authConfig(token));
      await refreshCart();
      setSelectedBook(null);
    } catch (err) {
      setBookActionError(errorMessage(err));
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <div
      dir="ltr"
      style={{
        minHeight: '100vh',
        background:
          'radial-gradient(circle at top right, rgba(200, 109, 81, 0.12), transparent 45%), #F6EFE6',
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        color: '#2C221E',
        paddingBottom: '52px',
      }}
    >
      <style>{`
        .beige-search-input::placeholder {
          color: #9A887B;
        }
        .beige-search-input:focus,
        .beige-select:focus {
          border-color: #C86D51 !important;
          box-shadow: 0 0 0 3px rgba(200, 109, 81, 0.18) !important;
          background-color: #FFFFFF !important;
        }
        .beige-select option {
          background-color: #FFFDF9;
          color: #2C221E;
        }
        @keyframes beigePulse {
          0%, 100% { opacity: 0.45; }
          50% { opacity: 0.85; }
        }
        .beige-skeleton {
          animation: beigePulse 1.4s ease-in-out infinite;
          background-color: #EFE5D8;
        }
      `}</style>

      {/* Warm Beige & Terracotta Header Bar */}
      <header
        style={{
          background: 'linear-gradient(135deg, #E8D8C6 0%, #DFC3AC 55%, #C86D51 100%)',
          borderBottom: '1px solid #DEC8B2',
          color: '#2A1D17',
          padding: '24px',
          marginBottom: '28px',
          boxShadow: '0 6px 20px rgba(74, 52, 38, 0.08)',
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '14px',
            flexWrap: 'wrap',
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: '26px',
              fontWeight: '700',
              letterSpacing: '-0.3px',
              color: '#2A1D17',
            }}
          >
            Browse Available Books
          </h1>
          {!loading && !error && (
            <span
              style={{
                backgroundColor: '#FFFDF9',
                color: '#8E432C',
                padding: '6px 14px',
                borderRadius: '999px',
                fontSize: '13px',
                fontWeight: '700',
                border: '1px solid rgba(142, 67, 44, 0.25)',
              }}
            >
              {totalBooks} Books Available
            </span>
          )}
        </div>
      </header>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
        {/* Search, Category, Condition, Sort & Reset Toolbar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: hasActiveFilters
              ? 'repeat(auto-fit, minmax(175px, 1fr))'
              : 'repeat(auto-fit, minmax(195px, 1fr))',
            gap: '12px',
            backgroundColor: '#FFFDF9',
            border: '1px solid #E6D7C5',
            borderRadius: '16px',
            padding: '14px',
            marginBottom: '18px',
            boxShadow: '0 6px 18px rgba(74, 52, 38, 0.06)',
            alignItems: 'center',
          }}
        >
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <span
              style={{
                position: 'absolute',
                left: '14px',
                color: '#B85A3E',
                fontSize: '14px',
                pointerEvents: 'none',
              }}
            >
              🔍
            </span>
            <input
              type="text"
              className="beige-search-input"
              placeholder="Search by title, author, or category..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              style={{
                width: '100%',
                padding: search ? '11px 36px 11px 38px' : '11px 14px 11px 38px',
                borderRadius: '11px',
                border: '1px solid #DFCBB7',
                fontSize: '14px',
                backgroundColor: '#FBF5EE',
                color: '#2C221E',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease',
              }}
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch('');
                  setDebouncedSearch('');
                  setPage(1);
                }}
                style={{
                  position: 'absolute',
                  right: '10px',
                  background: 'transparent',
                  border: 'none',
                  color: '#7A685C',
                  fontSize: '16px',
                  cursor: 'pointer',
                  padding: '2px 6px',
                  lineHeight: 1,
                }}
              >
                ×
              </button>
            )}
          </div>

          <select
            className="beige-select"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            style={{
              padding: '11px 14px',
              borderRadius: '11px',
              border: '1px solid #DFCBB7',
              fontSize: '14px',
              backgroundColor: '#FBF5EE',
              color: '#2C221E',
              cursor: 'pointer',
              outline: 'none',
              transition: 'border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease',
            }}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            className="beige-select"
            value={selectedCondition}
            onChange={(e) => {
              setSelectedCondition(e.target.value);
              setPage(1);
            }}
            style={{
              padding: '11px 14px',
              borderRadius: '11px',
              border: '1px solid #DFCBB7',
              fontSize: '14px',
              backgroundColor: '#FBF5EE',
              color: '#2C221E',
              cursor: 'pointer',
              outline: 'none',
              transition: 'border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease',
            }}
          >
            <option value="">All Conditions</option>
            {CONDITIONS.map((cond) => (
              <option key={cond} value={cond}>
                {cond}
              </option>
            ))}
          </select>

          <select
            className="beige-select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            style={{
              padding: '11px 14px',
              borderRadius: '11px',
              border: '1px solid #DFCBB7',
              fontSize: '14px',
              backgroundColor: '#FBF5EE',
              color: '#2C221E',
              cursor: 'pointer',
              outline: 'none',
              transition: 'border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease',
            }}
          >
            <option value="newest">Sort: Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                padding: '11px 14px',
                borderRadius: '11px',
                border: '1px solid rgba(200, 109, 81, 0.45)',
                backgroundColor: '#F6E4D8',
                color: '#8E432C',
                fontSize: '13.5px',
                fontWeight: '700',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Showing Range Indicator */}
        {!loading && !error && books.length > 0 && (
          <div
            style={{
              fontSize: '13px',
              color: '#6E5D51',
              marginBottom: '18px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <span>
              Showing <strong style={{ color: '#2C221E' }}>{startIndex}–{endIndex}</strong> of{' '}
              <strong style={{ color: '#B85A3E' }}>{totalBooks}</strong> books
            </span>
            {selectedCondition && (
              <span style={{ color: '#B85A3E', fontWeight: '600' }}>
                Condition: {selectedCondition}
              </span>
            )}
          </div>
        )}

        {/* Skeleton Loading Cards */}
        {loading && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: '22px',
            }}
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: '#FFFDF9',
                  border: '1px solid #E6D7C5',
                  borderRadius: '14px',
                  padding: '15px 15px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <div
                  className="beige-skeleton"
                  style={{ width: '100%', height: '290px', borderRadius: '10px', marginBottom: '14px' }}
                />
                <div
                  className="beige-skeleton"
                  style={{ width: '75%', height: '16px', borderRadius: '6px', marginBottom: '8px' }}
                />
                <div
                  className="beige-skeleton"
                  style={{ width: '50%', height: '13px', borderRadius: '6px', marginBottom: '12px' }}
                />
                <div
                  className="beige-skeleton"
                  style={{ width: '40%', height: '16px', borderRadius: '6px' }}
                />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div
            style={{
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              color: '#B91C1C',
              padding: '16px',
              borderRadius: '12px',
              textAlign: 'center',
            }}
          >
            {error}
          </div>
        )}

        {!loading && !error && books.length === 0 && (
          <div
            style={{
              backgroundColor: '#FFFDF9',
              border: '1px solid #E6D7C5',
              borderRadius: '14px',
              padding: '48px 20px',
              textAlign: 'center',
              color: '#6E5D51',
            }}
          >
            <p style={{ fontSize: '17px', margin: '0 0 6px', fontWeight: '700', color: '#2C221E' }}>
              No books found
            </p>
            <p style={{ fontSize: '14px', margin: '0 0 14px' }}>
              Try searching with another title, author, category, or condition.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  border: '1px solid #C86D51',
                  backgroundColor: '#C86D51',
                  color: '#FFFDF9',
                  fontSize: '13.5px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Reset Filters
              </button>
            )}
          </div>
        )}

        {/* Book Cards Grid */}
        {!loading && !error && books.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: '22px',
            }}
          >
            {books.map((book) => {
              const isHovered = hoveredId === book.id;
              return (
                <div
                  key={book.id}
                  onClick={() => openBook(book)}
                  onMouseEnter={() => setHoveredId(book.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  style={{
                    backgroundColor: '#FFFDF9',
                    border: isHovered ? '1px solid #C86D51' : '1px solid #E6D7C5',
                    borderRadius: '14px',
                    padding: '15px 15px 18px',
                    boxShadow: isHovered
                      ? '0 14px 26px rgba(74, 52, 38, 0.14)'
                      : '0 4px 14px rgba(74, 52, 38, 0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transform: isHovered ? 'translateY(-4px)' : 'translateY(0)',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '290px',
                      backgroundColor: '#F5ECE1',
                      borderRadius: '10px',
                      border: '1px solid #EADBC9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      marginBottom: '14px',
                      padding: '8px',
                      boxSizing: 'border-box',
                    }}
                  >
                    {book.image ? (
                      <img
                        src={imageUrl(book.image)}
                        alt={book.title}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          borderRadius: '6px',
                          boxShadow: '0 6px 14px rgba(44, 34, 30, 0.14)',
                        }}
                      />
                    ) : (
                      <span style={{ color: '#8E7C6F', fontSize: '13px' }}>No Cover</span>
                    )}
                  </div>

                  <h3
                    style={{
                      margin: '0 0 4px',
                      fontSize: '16px',
                      fontWeight: '700',
                      color: '#2C221E',
                      lineHeight: '1.35',
                    }}
                  >
                    {book.title}
                  </h3>

                  <p style={{ margin: '0 0 6px', fontSize: '13.5px', color: '#6E5D51' }}>
                    {book.author}
                  </p>

                  <span
                    style={{
                      backgroundColor: '#F7E7DC',
                      color: '#9A482F',
                      border: '1px solid rgba(200, 109, 81, 0.28)',
                      padding: '2px 9px',
                      borderRadius: '999px',
                      fontSize: '11.5px',
                      fontWeight: '600',
                      marginBottom: '10px',
                    }}
                  >
                    {book.book_condition}
                  </span>

                  <div
                    style={{
                      marginTop: 'auto',
                      fontSize: '16px',
                      fontWeight: '700',
                      color: '#B85A3E',
                    }}
                  >
                    {Number(book.price).toFixed(2)} EGP
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination with Page Numbers */}
        {!loading && !error && totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '8px',
              marginTop: '36px',
              flexWrap: 'wrap',
            }}
          >
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              style={{
                padding: '9px 16px',
                borderRadius: '10px',
                border: '1px solid #DFCBB7',
                backgroundColor: page <= 1 ? '#EFE6DC' : '#FFFDF9',
                color: page <= 1 ? '#A69588' : '#2C221E',
                fontWeight: '600',
                cursor: page <= 1 ? 'not-allowed' : 'pointer',
              }}
            >
              Previous
            </button>

            {pageNumbers.map((num, idx) => {
              const prev = pageNumbers[idx - 1];
              const showEllipsis = prev && num - prev > 1;
              const isActive = num === page;
              return (
                <span key={num} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  {showEllipsis && <span style={{ color: '#8E7C6F', padding: '0 2px' }}>...</span>}
                  <button
                    type="button"
                    onClick={() => setPage(num)}
                    style={{
                      minWidth: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      border: isActive ? '1px solid #C86D51' : '1px solid #DFCBB7',
                      backgroundColor: isActive ? '#C86D51' : '#FFFDF9',
                      color: isActive ? '#FFFDF9' : '#2C221E',
                      fontWeight: isActive ? '700' : '600',
                      cursor: 'pointer',
                    }}
                  >
                    {num}
                  </button>
                </span>
              );
            })}

            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              style={{
                padding: '9px 16px',
                borderRadius: '10px',
                border: '1px solid #DFCBB7',
                backgroundColor: page >= totalPages ? '#EFE6DC' : '#FFFDF9',
                color: page >= totalPages ? '#A69588' : '#2C221E',
                fontWeight: '600',
                cursor: page >= totalPages ? 'not-allowed' : 'pointer',
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Book Details Modal */}
      {selectedBook && (
        <div
          onClick={() => setSelectedBook(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(44, 34, 30, 0.52)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '560px',
              backgroundColor: '#FFFDF9',
              border: '1px solid #C86D51',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 22px 50px rgba(44, 34, 30, 0.25)',
              color: '#2C221E',
              textAlign: 'left',
              position: 'relative',
            }}
          >
            <button
              type="button"
              aria-label="Close modal"
              onClick={() => setSelectedBook(null)}
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                backgroundColor: '#F5ECE1',
                border: '1px solid #DFCBB7',
                color: '#2C221E',
                borderRadius: '8px',
                width: '32px',
                height: '32px',
                cursor: 'pointer',
                fontSize: '18px',
                lineHeight: 1,
              }}
            >
              ×
            </button>

            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
              <div
                style={{
                  width: '145px',
                  height: '210px',
                  backgroundColor: '#F5ECE1',
                  borderRadius: '10px',
                  border: '1px solid #EADBC9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '6px',
                  flexShrink: 0,
                }}
              >
                {selectedBook.image ? (
                  <img
                    src={imageUrl(selectedBook.image)}
                    alt={selectedBook.title}
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <span style={{ color: '#8E7C6F', fontSize: '12px' }}>No Cover</span>
                )}
              </div>

              <div style={{ flex: 1, minWidth: '210px', paddingRight: '24px' }}>
                <span
                  style={{
                    display: 'inline-block',
                    backgroundColor: '#F7E7DC',
                    color: '#9A482F',
                    border: '1px solid rgba(200, 109, 81, 0.3)',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: '600',
                    marginBottom: '8px',
                  }}
                >
                  {selectedBook.category_name || 'General'}
                </span>

                <h2 style={{ margin: '0 0 6px', fontSize: '21px', fontWeight: '700' }}>
                  {selectedBook.title}
                </h2>

                <p style={{ margin: '0 0 4px', fontSize: '14px', color: '#5A4B40' }}>
                  <strong>Author:</strong> {selectedBook.author}
                </p>

                <p style={{ margin: '0 0 4px', fontSize: '13.5px', color: '#6E5D51' }}>
                  <strong>Condition:</strong> {selectedBook.book_condition}
                </p>

                {selectedBook.seller_name && (
                  <p style={{ margin: '0 0 4px', fontSize: '13.5px', color: '#6E5D51' }}>
                    <strong>Seller:</strong> {selectedBook.seller_name}
                  </p>
                )}
                {selectedBook.created_at && (
                  <p style={{ margin: '0 0 4px', fontSize: '13.5px', color: '#6E5D51' }}>
                    <strong>Listed:</strong> {new Date(selectedBook.created_at).toLocaleDateString()}
                  </p>
                )}

                {selectedBook.isbn && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                      margin: '0 0 10px',
                    }}
                  >
                    <span style={{ fontSize: '13px', color: '#7A685C' }}>
                      <strong>ISBN:</strong> {selectedBook.isbn}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyIsbn(selectedBook.isbn)}
                      style={{
                        padding: '3px 9px',
                        borderRadius: '7px',
                        border: '1px solid rgba(200, 109, 81, 0.45)',
                        backgroundColor: '#F7E7DC',
                        color: '#8E432C',
                        fontSize: '11.5px',
                        fontWeight: '600',
                        cursor: 'pointer',
                      }}
                    >
                      {copiedIsbn ? 'Copied!' : 'Copy ISBN'}
                    </button>
                  </div>
                )}

                <div style={{ fontSize: '20px', fontWeight: '700', color: '#B85A3E' }}>
                  {Number(selectedBook.price).toFixed(2)} EGP
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: '18px',
                padding: '14px 16px',
                borderRadius: '12px',
                backgroundColor: '#FBF5EE',
                border: '1px solid #E6D7C5',
              }}
            >
              <div
                style={{
                  fontSize: '12.5px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.4px',
                  color: '#B85A3E',
                  marginBottom: '6px',
                }}
              >
                Book Summary
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: '13.5px',
                  lineHeight: '1.6',
                  color: '#3D302A',
                }}
              >
                {getBookSummary(selectedBook)}
              </p>
            </div>

            {detailsLoading && <p className="book-modal-status">Loading book details…</p>}
            {bookActionError && <p className="book-modal-error" role="alert">{bookActionError}</p>}

            <div
              style={{
                marginTop: '18px',
                display: 'flex',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              {selectedBook.status === 'Available' && Number(selectedBook.seller_id) !== Number(user?.id) && (
                <button
                  type="button"
                  disabled={addingToCart || detailsLoading}
                  onClick={addSelectedBookToCart}
                  style={{
                    padding: '9px 20px',
                    borderRadius: '10px',
                    border: '1px solid #C86D51',
                    backgroundColor: '#FFFDF9',
                    color: '#8E432C',
                    fontSize: '14px',
                    fontWeight: '700',
                    cursor: addingToCart || detailsLoading ? 'wait' : 'pointer',
                  }}
                >
                  {addingToCart ? 'Adding…' : 'Add to Cart'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedBook(null)}
                style={{
                  padding: '9px 20px',
                  borderRadius: '10px',
                  border: '1px solid #C86D51',
                  backgroundColor: '#C86D51',
                  color: '#FFFDF9',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}