import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { api, authConfig, errorMessage, fieldErrors } from '../api';
import { BookCover, Loading, Money, Notice, PageHeading, Pager } from '../components/UI';

export function CartPage() {
  const { token, onAuthExpired, refreshCart } = useOutletContext();
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadCart = useCallback(async () => {
    try {
      const { data } = await api.get('/cart', authConfig(token));
      setCart(data);
      setError('');
    } catch (err) {
      if (err.response?.status === 401) onAuthExpired();
      else setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [token, onAuthExpired]);

  useEffect(() => { loadCart(); }, [loadCart]);

  const remove = async (bookId) => {
    setError('');
    try {
      await api.delete(`/cart/${bookId}`, authConfig(token));
      await loadCart();
      await refreshCart();
    } catch (err) {
      if (err.response?.status === 401) onAuthExpired();
      else setError(errorMessage(err));
    }
  };

  return (
    <section className="page">
      <PageHeading eyebrow="Your picks" title="Shopping cart" description="Every listing is a single copy, so quantity is always one." />
      <Notice error={error} />
      {loading && <Loading />}
      {!loading && cart?.items?.length === 0 && (
        <div className="panel empty-state">
          <h2>Your cart is waiting for a good book.</h2>
          <p>Browse the collection and add something you would love to read.</p>
          <Link className="button button-primary" to="/books">Browse books</Link>
        </div>
      )}
      {!loading && cart?.items?.length > 0 && (
        <div className="two-column-layout">
          <div className="panel item-list">
            {cart.items.map((item) => (
              <article className={`cart-item ${!item.available ? 'cart-item-unavailable' : ''}`} key={item.book_id}>
                <BookCover image={item.image} title={item.title} />
                <div className="cart-item-details">
                  <h2>{item.title}</h2>
                  <p>{item.author}</p>
                  <p className="form-hint">Seller: {item.seller_name}</p>
                  {!item.available && <span className="status-pill status-sold">No longer available</span>}
                </div>
                <div className="cart-item-actions">
                  <Money value={item.price} />
                  <button className="text-button" type="button" onClick={() => remove(item.book_id)}>Remove</button>
                </div>
              </article>
            ))}
          </div>
          <aside className="panel order-summary">
            <h2>Order summary</h2>
            <div className="summary-row"><span>Available books</span><strong>{cart.items.filter((item) => item.available).length}</strong></div>
            <div className="summary-row summary-total"><span>Total</span><Money value={cart.total} /></div>
            <button
              className="button button-primary button-wide"
              type="button"
              disabled={!cart.items.some((item) => item.available)}
              onClick={() => navigate('/checkout')}
            >
              Continue to checkout
            </button>
            <p className="form-hint">Unavailable books are excluded from checkout.</p>
          </aside>
        </div>
      )}
    </section>
  );
}

const SHIPPING_FIELDS = [
  ['ship_name', 'Recipient name', 'text'],
  ['ship_address', 'Address', 'text'],
  ['ship_city', 'City', 'text'],
  ['ship_phone', 'Phone number', 'tel'],
];

export function CheckoutPage() {
  const { token, onAuthExpired, refreshCart } = useOutletContext();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [shipping, setShipping] = useState({ ship_name: '', ship_address: '', ship_city: '', ship_phone: '' });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api.get('/orders/checkout/summary', authConfig(token))
      .then(({ data }) => {
        if (!active) return;
        setSummary(data);
        setShipping(data.shipping);
        if (data.payment_methods?.[0]) setPaymentMethod(data.payment_methods[0].value);
      })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401) onAuthExpired();
        else setError(errorMessage(err));
      });
    return () => { active = false; };
  }, [token, onAuthExpired]);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setErrors({});
    try {
      const { data } = await api.post('/orders/checkout', {
        ...shipping,
        payment_method: paymentMethod,
        book_ids: summary.items.map((item) => item.book_id),
      }, authConfig(token));
      if (data.payment_url) {
        window.location.assign(data.payment_url);
        return;
      }
      await refreshCart();
      navigate(`/orders/${data.order_id}?placed=1`);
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

  if (!summary && !error) return <section className="page"><Loading /></section>;

  return (
    <section className="page">
      <PageHeading eyebrow="Almost yours" title="Checkout" description="Review your books and confirm delivery details." />
      <Notice error={error} />
      {summary && (
        <div className="two-column-layout">
          <form className="panel form-stack" onSubmit={submit}>
            <h2>Shipping details</h2>
            {SHIPPING_FIELDS.map(([name, label, type]) => (
              <label className="field" key={name}>
                <span>{label}</span>
                <input
                  type={type}
                  required
                  value={shipping[name] || ''}
                  aria-invalid={Boolean(errors[name])}
                  onChange={(event) => {
                    setShipping((current) => ({ ...current, [name]: event.target.value }));
                    setErrors((current) => ({ ...current, [name]: '' }));
                  }}
                />
                {errors[name] && <small className="field-error">{errors[name]}</small>}
              </label>
            ))}

            <h2 className="section-title">Payment method</h2>
            <div className="payment-options">
              {summary.payment_methods.map((method) => (
                <label className="payment-option" key={method.value}>
                  <input
                    type="radio"
                    name="payment_method"
                    value={method.value}
                    checked={paymentMethod === method.value}
                    onChange={() => setPaymentMethod(method.value)}
                  />
                  <span><strong>{method.label}</strong>
                    <small>{method.value === 'COD' ? 'Pay when your order arrives.' : 'A demo gateway will open; no real card is used or stored.'}</small>
                  </span>
                </label>
              ))}
            </div>
            {errors.payment_method && <small className="field-error">{errors.payment_method}</small>}
            <button className="button button-primary button-wide" disabled={submitting || !summary.items.length}>
              {submitting ? 'Placing order…' : 'Place order'}
            </button>
          </form>

          <aside className="panel order-summary">
            <h2>Order summary</h2>
            {summary.items.map((item) => (
              <div className="summary-book" key={item.book_id}>
                <BookCover image={item.image} title={item.title} />
                <div><strong>{item.title}</strong><small>{item.author}</small><Money value={item.price} /></div>
              </div>
            ))}
            {summary.unavailable.length > 0 && (
              <Notice error={`${summary.unavailable.length} unavailable book(s) will not be included.`} />
            )}
            <div className="summary-row summary-total"><span>Total</span><Money value={summary.total} /></div>
            {!summary.items.length && <Link className="button button-outline button-wide" to="/cart">Return to cart</Link>}
          </aside>
        </div>
      )}
    </section>
  );
}

export function OrdersPage() {
  const { token, onAuthExpired } = useOutletContext();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/orders', { params: { page }, ...authConfig(token) })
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
      <PageHeading eyebrow="Your purchases" title="My orders" description="Keep track of recent orders and their status." />
      <Notice error={error} />
      {!result && !error && <Loading />}
      {result?.items?.length === 0 && <div className="panel empty-state"><h2>No orders yet</h2><Link className="button button-primary" to="/books">Find a book</Link></div>}
      {result?.items?.length > 0 && (
        <>
          <div className="panel table-wrap">
            <table className="data-table">
              <thead><tr><th>Order</th><th>Date</th><th>Books</th><th>Total</th><th>Status</th><th /></tr></thead>
              <tbody>{result.items.map((order) => (
                <tr key={order.id}>
                  <td>#{order.id}</td>
                  <td>{new Date(order.created_at).toLocaleDateString()}</td>
                  <td>{order.item_count}</td>
                  <td><Money value={order.total} /></td>
                  <td><span className="status-pill">{order.status}</span></td>
                  <td><Link className="text-button" to={`/orders/${order.id}`}>Details</Link></td>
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

export function OrderDetailPage() {
  const { id } = useParams();
  const { token, onAuthExpired } = useOutletContext();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get(`/orders/${id}`, authConfig(token))
      .then(({ data }) => { if (active) setOrder(data); })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401) onAuthExpired();
        else setError(errorMessage(err));
      });
    return () => { active = false; };
  }, [id, token, onAuthExpired]);

  return (
    <section className="page">
      <PageHeading eyebrow="Order details" title={`Order #${id}`} action={<Link className="button button-outline" to="/orders">Back to orders</Link>} />
      {searchParams.get('placed') === '1' && <Notice success="Your order was placed successfully." />}
      <Notice error={error} />
      {!order && !error && <Loading />}
      {order && (
        <div className="two-column-layout">
          <div className="panel item-list">
            <h2>Books in this order</h2>
            {order.items.map((item) => (
              <article className="cart-item" key={item.book_id}>
                <BookCover image={item.image} title={item.title} />
                <div className="cart-item-details"><h2>{item.title}</h2><p>Seller: {item.seller_name}</p></div>
                <Money value={item.price_at_purchase} />
              </article>
            ))}
          </div>
          <aside className="panel order-summary">
            <h2>Delivery</h2>
            <p><strong>{order.ship_name}</strong></p>
            <p>{order.ship_address}, {order.ship_city}</p>
            <p>{order.ship_phone}</p>
            <hr />
            <div className="summary-row"><span>Date</span><strong>{new Date(order.created_at).toLocaleString()}</strong></div>
            <div className="summary-row"><span>Payment</span><strong>{order.payment_method === 'COD' ? 'Cash on Delivery' : 'Simulated Online Payment'}</strong></div>
            <div className="summary-row"><span>Status</span><span className="status-pill">{order.status}</span></div>
            <div className="summary-row summary-total"><span>Total</span><Money value={order.total} /></div>
          </aside>
        </div>
      )}
    </section>
  );
}

export function PaymentResultPage() {
  const [searchParams] = useSearchParams();
  const { token, onAuthExpired } = useOutletContext();
  const orderId = searchParams.get('order_id');
  const status = searchParams.get('status');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) return undefined;
    let active = true;
    api.get(`/orders/${orderId}`, authConfig(token))
      .then(({ data }) => { if (active) setOrder(data); })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401) onAuthExpired();
        else setError(errorMessage(err));
      });
    return () => { active = false; };
  }, [orderId, token, onAuthExpired]);

  const successful = status === 'success' && order?.status === 'Placed';
  const waiting = status === 'success' && (!order || order.status === 'Pending Payment') && !error;
  return (
    <section className="page">
      <div className={`panel payment-result ${successful ? 'payment-success' : 'payment-other'}`}>
        <p className="eyebrow">Simulated payment</p>
        <h1>{waiting ? 'Checking payment…' : successful ? 'Payment confirmed' : status === 'cancelled' ? 'Payment cancelled' : 'Payment not completed'}</h1>
        <p>
          {error
            ? error
            : successful
              ? `Order #${orderId} is confirmed. No real payment details were used.`
              : waiting
                ? 'We are checking the order status with the bookstore.'
                : 'Your books were not sold. You can return to your cart and try again.'}
        </p>
        <div className="button-row">
          {orderId && order?.status === 'Placed' && <Link className="button button-primary" to={`/orders/${orderId}`}>View order</Link>}
          <Link className="button button-outline" to={successful ? '/orders' : '/cart'}>
            {successful ? 'My orders' : 'Return to cart'}
          </Link>
        </div>
      </div>
    </section>
  );
}
