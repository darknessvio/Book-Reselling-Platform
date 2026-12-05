import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { api, authConfig, errorMessage, fieldErrors } from '../api';
import { BookCover, Loading, Money, Notice, PageHeading, Pager } from '../components/UI';

const CONDITIONS = ['New', 'Like New', 'Good', 'Acceptable'];
const EMPTY_BOOK = {
  title: '',
  author: '',
  category_id: '',
  book_condition: 'Good',
  price: '',
  isbn: '',
  description: '',
};

function validateCover(file) {
  if (!file) return '';
  if (!['image/jpeg', 'image/png'].includes(file.type)) return 'Choose a JPG or PNG image.';
  if (file.size > 2 * 1024 * 1024) return 'The cover image must be 2 MB or smaller.';
  return '';
}

export function SellBookPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { token, onAuthExpired } = useOutletContext();
  const [book, setBook] = useState(EMPTY_BOOK);
  const [categories, setCategories] = useState([]);
  const [cover, setCover] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(editing);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api.get('/books/categories', authConfig(token))
      .then(({ data }) => { if (active) setCategories(data); })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401) onAuthExpired();
        else setError(errorMessage(err));
      });
    if (editing) {
      api.get(`/books/${id}`, authConfig(token))
        .then(({ data }) => {
          if (active) setBook({
            title: data.title,
            author: data.author,
            category_id: String(data.category_id),
            book_condition: data.book_condition,
            price: String(data.price),
            isbn: data.isbn || '',
            description: data.description || '',
          });
        })
        .catch((err) => {
          if (!active) return;
          if (err.response?.status === 401) onAuthExpired();
          else setError(errorMessage(err));
        })
        .finally(() => { if (active) setLoading(false); });
    }
    return () => { active = false; };
  }, [editing, id, token, onAuthExpired]);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setErrors({});
    const coverError = editing ? validateCover(cover) : (!cover ? 'A cover image is required.' : validateCover(cover));
    if (coverError) {
      setErrors({ image: coverError });
      return;
    }
    setSubmitting(true);
    const formData = new FormData();
    Object.entries(book).forEach(([key, value]) => formData.append(key, value));
    if (cover) formData.append('image', cover);
    try {
      if (editing) await api.put(`/books/${id}`, formData, authConfig(token));
      else await api.post('/books', formData, authConfig(token));
      navigate('/listings');
    } catch (err) {
      if (err.response?.status === 401) onAuthExpired();
      else {
        setErrors(fieldErrors(err));
        setError(errorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <section className="page"><Loading /></section>;

  return (
    <section className="page">
      <PageHeading
        eyebrow="Seller studio"
        title={editing ? 'Edit listing' : 'Sell a book'}
        description="Add a book to the marketplace. Listings are single-copy and priced in EGP."
        action={<Link className="button button-outline" to="/listings">My listings</Link>}
      />
      <Notice error={error} />
      <form className="panel form-grid" onSubmit={submit}>
        {[
          ['title', 'Book title', 'text'],
          ['author', 'Author', 'text'],
          ['price', 'Price (EGP)', 'number'],
          ['isbn', 'ISBN (optional)', 'text'],
        ].map(([name, label, type]) => (
          <label className="field" key={name}>
            <span>{label}</span>
            <input
              type={type}
              min={type === 'number' ? '0.01' : undefined}
              step={type === 'number' ? '0.01' : undefined}
              required={name !== 'isbn'}
              value={book[name]}
              aria-invalid={Boolean(errors[name])}
              onChange={(event) => setBook((current) => ({ ...current, [name]: event.target.value }))}
            />
            {errors[name] && <small className="field-error">{errors[name]}</small>}
          </label>
        ))}
        <label className="field">
          <span>Category</span>
          <select
            required
            value={book.category_id}
            aria-invalid={Boolean(errors.category_id)}
            onChange={(event) => setBook((current) => ({ ...current, category_id: event.target.value }))}
          >
            <option value="">Choose a category</option>
            {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
          </select>
          {errors.category_id && <small className="field-error">{errors.category_id}</small>}
        </label>
        <label className="field">
          <span>Condition</span>
          <select
            required
            value={book.book_condition}
            aria-invalid={Boolean(errors.book_condition)}
            onChange={(event) => setBook((current) => ({ ...current, book_condition: event.target.value }))}
          >
            {CONDITIONS.map((condition) => <option value={condition} key={condition}>{condition}</option>)}
          </select>
          {errors.book_condition && <small className="field-error">{errors.book_condition}</small>}
        </label>
        <label className="field field-full">
          <span>Description</span>
          <textarea
            rows="5"
            maxLength="5000"
            value={book.description}
            onChange={(event) => setBook((current) => ({ ...current, description: event.target.value }))}
          />
          {errors.description && <small className="field-error">{errors.description}</small>}
        </label>
        <label className="field field-full">
          <span>Cover image {editing ? '(optional when editing)' : '(JPG or PNG, up to 2 MB)'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png"
            required={!editing}
            onChange={(event) => {
              const nextCover = event.target.files?.[0] || null;
              setCover(nextCover);
              setErrors((current) => ({ ...current, image: validateCover(nextCover) }));
            }}
          />
          {errors.image && <small className="field-error">{errors.image}</small>}
        </label>
        <div className="form-actions field-full">
          <button className="button button-primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : editing ? 'Save changes' : 'List book for sale'}
          </button>
          <Link className="button button-outline" to="/listings">Cancel</Link>
        </div>
      </form>
    </section>
  );
}

export function ListingsPage() {
  const { token, onAuthExpired } = useOutletContext();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/books/mine', { params: { page }, ...authConfig(token) })
      .then(({ data }) => { if (active) { setError(''); setResult(data); } })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401) onAuthExpired();
        else setError(errorMessage(err));
      });
    return () => { active = false; };
  }, [page, token, onAuthExpired]);

  const remove = async (bookId) => {
    if (!window.confirm('Delete this available listing?')) return;
    setError('');
    try {
      await api.delete(`/books/${bookId}`, authConfig(token));
      const { data } = await api.get('/books/mine', { params: { page }, ...authConfig(token) });
      setResult(data);
    } catch (err) {
      if (err.response?.status === 401) onAuthExpired();
      else setError(errorMessage(err));
    }
  };

  return (
    <section className="page">
      <PageHeading
        eyebrow="Seller studio"
        title="My listings"
        description="Track your available and sold books."
        action={<Link className="button button-primary" to="/sell">+ List a book</Link>}
      />
      <Notice error={error} />
      {!result && !error && <Loading />}
      {result?.items?.length === 0 && <div className="panel empty-state"><h2>No listings yet</h2><p>List your first book to start selling.</p><Link className="button button-primary" to="/sell">List a book</Link></div>}
      {result?.items?.length > 0 && (
        <>
          <div className="listing-grid">
            {result.items.map((book) => (
              <article className="panel listing-card" key={book.id}>
                <BookCover image={book.image} title={book.title} />
                <div className="listing-card-body">
                  <h2>{book.title}</h2>
                  <p>{book.author}</p>
                  <Money value={book.price} />
                  <span className={`status-pill ${book.status === 'Sold' ? 'status-sold' : 'status-available'}`}>{book.status}</span>
                  <small>Listed {new Date(book.created_at).toLocaleDateString()}</small>
                  {book.status === 'Available' && (
                    <div className="button-row">
                      <Link className="button button-outline" to={`/listings/${book.id}/edit`}>Edit</Link>
                      <button className="button button-danger" type="button" onClick={() => remove(book.id)}>Delete</button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
          <Pager page={page} pages={result.pages} onPageChange={setPage} />
        </>
      )}
    </section>
  );
}

export function SalesPage() {
  const { token, onAuthExpired } = useOutletContext();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/orders/sales', { params: { page }, ...authConfig(token) })
      .then(({ data }) => { if (active) { setError(''); setResult(data); } })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401) onAuthExpired();
        else setError(errorMessage(err));
      });
    return () => { active = false; };
  }, [page, token, onAuthExpired]);

  return (
    <section className="page">
      <PageHeading eyebrow="Seller studio" title="My sales" description="Sale and delivery information is visible only to the seller." />
      <Notice error={error} />
      {!result && !error && <Loading />}
      {result?.items?.length === 0 && <div className="panel empty-state"><h2>No sales yet</h2><p>Completed orders for your books will appear here.</p></div>}
      {result?.items?.length > 0 && (
        <>
          <div className="panel table-wrap">
            <table className="data-table">
              <thead><tr><th>Book</th><th>Sale date</th><th>Order</th><th>Price</th><th>Buyer / delivery</th></tr></thead>
              <tbody>{result.items.map((sale) => (
                <tr key={`${sale.order_id}-${sale.book_id}`}>
                  <td>{sale.title}</td>
                  <td>{new Date(sale.sale_date).toLocaleDateString()}</td>
                  <td>#{sale.order_id}</td>
                  <td><Money value={sale.price} /></td>
                  <td>
                    <strong>{sale.buyer_name}</strong><br />
                    <a href={`tel:${sale.buyer_phone}`}>{sale.buyer_phone}</a><br />
                    {sale.ship_address}, {sale.ship_city}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <Pager page={page} pages={result.pages} onPageChange={setPage} />
        </>
      )}
    </section>
  );
}
