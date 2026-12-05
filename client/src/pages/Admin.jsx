import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api, authConfig, errorMessage } from '../api';
import { Loading, Money, Notice, PageHeading, Pager } from '../components/UI';

const TABS = [
  ['books', 'Books'],
  ['transactions', 'Transactions'],
  ['users', 'Users'],
];

export default function AdminPage() {
  const { token, onAuthExpired } = useOutletContext();
  const [tab, setTab] = useState('books');
  const [dashboard, setDashboard] = useState(null);
  const [result, setResult] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/dashboard', authConfig(token))
      .then(({ data }) => setDashboard(data))
      .catch((err) => {
        if (err.response?.status === 401) onAuthExpired();
        else setError(errorMessage(err));
      });
  }, [token, onAuthExpired]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      const params = { page };
      let endpoint = `/admin/${tab}`;
      if (tab === 'books') {
        if (search.trim()) params.search = search.trim();
        if (status) params.status = status;
      } else if (tab === 'users') {
        if (search.trim()) params.search = search.trim();
      } else {
        if (from) params.from = from;
        if (to) params.to = to;
      }

      try {
        const { data } = await api.get(endpoint, { params, ...authConfig(token) });
        if (active) { setError(''); setResult(data); }
      } catch (err) {
        if (!active) return;
        if (err.response?.status === 401) onAuthExpired();
        else setError(errorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => { active = false; clearTimeout(timer); };
  }, [tab, page, search, status, from, to, token, onAuthExpired]);

  const removeBook = async (book) => {
    if (!window.confirm('Remove this listing?')) return;
    setError('');
    try {
      await api.delete(`/admin/books/${book.id}`, authConfig(token));
      setResult((current) => current && ({
        ...current,
        items: current.items.filter((item) => item.id !== book.id),
        total: Math.max(0, current.total - 1),
      }));
      setDashboard((current) => current && ({
        ...current,
        books: Math.max(0, current.books - 1),
        available_books: Math.max(0, current.available_books - (book.status === 'Available' ? 1 : 0)),
        sold_books: Math.max(0, current.sold_books - (book.status === 'Sold' ? 1 : 0)),
      }));
    } catch (err) {
      if (err.response?.status === 401) onAuthExpired();
      else setError(errorMessage(err));
    }
  };

  const chooseTab = (nextTab) => {
    setTab(nextTab);
    setPage(1);
    setResult(null);
    setSearch('');
    setStatus('');
    setFrom('');
    setTo('');
  };

  return (
    <section className="page">
      <PageHeading eyebrow="Administration" title="Dashboard" description="Monitor the marketplace. Transactions and user details are read-only." />
      <Notice error={error} />

      {dashboard && (
        <div className="stat-grid">
          <div className="panel stat-card"><span>Registered users</span><strong>{dashboard.users}</strong></div>
          <div className="panel stat-card"><span>All book listings</span><strong>{dashboard.books}</strong></div>
          <div className="panel stat-card"><span>Available books</span><strong>{dashboard.available_books}</strong></div>
          <div className="panel stat-card"><span>Sold books</span><strong>{dashboard.sold_books}</strong></div>
          <div className="panel stat-card"><span>Transactions</span><strong>{dashboard.transactions}</strong></div>
        </div>
      )}

      <div className="admin-tabs" role="tablist" aria-label="Admin data">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            className={`admin-tab ${tab === key ? 'admin-tab-active' : ''}`}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => chooseTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        {(tab === 'books' || tab === 'users') && (
          <label className="field filter-search">
            <span>{tab === 'books' ? 'Search title' : 'Search name or login ID'}</span>
            <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
          </label>
        )}
        {tab === 'books' && (
          <label className="field">
            <span>Status</span>
            <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              <option value="Available">Available</option>
              <option value="Sold">Sold</option>
            </select>
          </label>
        )}
        {tab === 'transactions' && (
          <>
            <label className="field"><span>From</span><input type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} /></label>
            <label className="field"><span>To</span><input type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} /></label>
          </>
        )}
      </div>

      {loading && <Loading />}
      {!loading && result?.items?.length === 0 && <div className="panel empty-state"><h2>No {tab} found</h2></div>}
      {!loading && result?.items?.length > 0 && (
        <>
          <div className="panel table-wrap">
            {tab === 'books' && (
              <table className="data-table">
                <thead><tr><th>Title</th><th>Author</th><th>Price</th><th>Seller</th><th>Status</th><th>Listed</th><th /></tr></thead>
                <tbody>{result.items.map((book) => (
                  <tr key={book.id}>
                    <td>{book.title}</td><td>{book.author}</td><td><Money value={book.price} /></td>
                    <td>{book.seller_name}</td><td><span className="status-pill">{book.status}</span></td>
                    <td>{new Date(book.created_at).toLocaleDateString()}</td>
                    <td><button className="text-button text-danger" type="button" onClick={() => removeBook(book)}>Remove</button></td>
                  </tr>
                ))}</tbody>
              </table>
            )}
            {tab === 'transactions' && (
              <table className="data-table">
                <thead><tr><th>Transaction</th><th>Date</th><th>Order</th><th>Buyer</th><th>Seller</th><th>Book</th><th>Amount</th><th>Payment</th></tr></thead>
                <tbody>{result.items.map((item) => (
                  <tr key={item.id}>
                    <td>#{item.id}</td><td>{new Date(item.created_at).toLocaleDateString()}</td><td>#{item.order_id}</td>
                    <td>{item.buyer_name}</td><td>{item.seller_name}</td><td>{item.book_title}</td>
                    <td><Money value={item.amount} /></td><td>{item.payment_method === 'COD' ? 'Cash on Delivery' : 'Simulated Online'}</td>
                  </tr>
                ))}</tbody>
              </table>
            )}
            {tab === 'users' && (
              <table className="data-table">
                <thead><tr><th>Name</th><th>Login ID</th><th>Email</th><th>Phone</th><th>Address</th><th>Registered</th></tr></thead>
                <tbody>{result.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td><td>{item.login_id}</td><td>{item.email}</td><td>{item.phone}</td>
                    <td>{item.address}</td><td>{new Date(item.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>
          <Pager page={page} pages={result.pages} onPageChange={setPage} />
        </>
      )}
    </section>
  );
}
