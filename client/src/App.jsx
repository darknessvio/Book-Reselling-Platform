import { useCallback, useEffect, useState } from 'react';
import './App.css';
import {
  BrowserRouter,
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useOutletContext,
} from 'react-router-dom';
import { api, authConfig, errorMessage } from './api';
import { Loading, Notice } from './components/UI';
import Auth from './pages/Auth';
import AdminPage from './pages/Admin';
import Books from './pages/Books';
import {
  CartPage,
  CheckoutPage,
  OrderDetailPage,
  OrdersPage,
  PaymentResultPage,
} from './pages/Commerce';
import { ListingsPage, SalesPage, SellBookPage } from './pages/Seller';

const TOKEN_KEY = 'user_token';

function homeFor(user) {
  return user?.role === 'admin' ? '/admin' : '/books';
}

function RequireAuth({ user, checking }) {
  const location = useLocation();
  if (checking) return <Loading />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return <Outlet />;
}

function RequireRole({ user, role }) {
  const context = useOutletContext();
  if (user?.role !== role) return <Navigate to={homeFor(user)} replace />;
  return <Outlet context={context} />;
}

function AppShell({ user, token, onLogout, logoutError, onAuthExpired }) {
  const [cartCount, setCartCount] = useState(0);
  const [cartError, setCartError] = useState('');
  const location = useLocation();

  const refreshCart = useCallback(async () => {
    if (user?.role !== 'user') {
      return;
    }
    try {
      const { data } = await api.get('/cart', authConfig(token));
      setCartCount(data.count || 0);
      setCartError('');
    } catch (error) {
      if (error.response?.status === 401) onAuthExpired();
      else setCartError(errorMessage(error));
    }
  }, [token, user.role, onAuthExpired]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const navItems = user.role === 'admin'
    ? [['/admin', 'Dashboard']]
    : [
      ['/books', 'Browse books'],
      ['/cart', `Cart${cartCount ? ` (${cartCount})` : ''}`],
      ['/orders', 'My orders'],
      ['/sell', 'Sell a book'],
      ['/listings', 'My listings'],
      ['/sales', 'My sales'],
    ];

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="brand" to={homeFor(user)}>
            <span className="brand-mark">B</span>
            <span>Book Nook</span>
          </Link>
          <nav className="main-nav" aria-label="Main navigation">
            {navItems.map(([path, label]) => (
              <Link
                className={location.pathname === path ? 'nav-link nav-link-active' : 'nav-link'}
                key={path}
                to={path}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="account-nav">
            <span className="account-name">{user.name}</span>
            <button className="button button-outline button-small" type="button" onClick={onLogout}>Sign out</button>
          </div>
        </div>
      </header>
      <main className="main-content">
        <Notice error={logoutError || cartError} />
        <Outlet context={{ token, user, refreshCart, onAuthExpired }} />
      </main>
      <footer className="site-footer">
        <span>Book Nook</span>
        <span>Good books deserve another chapter.</span>
      </footer>
    </div>
  );
}

function AppRoutes() {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));
  const [logoutError, setLogoutError] = useState('');
  const [sessionError, setSessionError] = useState('');

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setUser(null);
    setChecking(false);
    setSessionError('');
    navigate('/login', { replace: true });
  }, [navigate]);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    api.get('/auth/me', authConfig(token))
      .then(({ data }) => { if (active) setUser(data); })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          setToken('');
          setUser(null);
        } else {
          setUser(null);
          setSessionError(errorMessage(error));
        }
      })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [token]);

  const login = (data) => {
    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setLogoutError('');
    setSessionError('');
    navigate(homeFor(data.user), { replace: true });
  };

  const logout = async () => {
    setLogoutError('');
    try {
      await api.post('/auth/logout', {}, authConfig(token));
      clearSession();
    } catch (error) {
      if (error.response?.status === 401) clearSession();
      else setLogoutError(errorMessage(error));
    }
  };

  const publicRedirect = user && !checking ? <Navigate to={homeFor(user)} replace /> : null;

  return (
    <Routes>
      <Route path="/login" element={checking ? <Loading /> : publicRedirect || <Auth key="login" mode="login" onLogin={login} initialError={sessionError} />} />
      <Route path="/register" element={checking ? <Loading /> : publicRedirect || <Auth key="register" mode="register" onLogin={login} initialError={sessionError} />} />
      <Route element={<RequireAuth user={user} checking={checking} />}>
        <Route element={<AppShell user={user} token={token} onLogout={logout} logoutError={logoutError} onAuthExpired={clearSession} />}>
          <Route element={<RequireRole user={user} role="user" />}>
            <Route index element={<Navigate to="/books" replace />} />
            <Route path="/books" element={<Books />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
            <Route path="/payment/result" element={<PaymentResultPage />} />
            <Route path="/sell" element={<SellBookPage />} />
            <Route path="/listings" element={<ListingsPage />} />
            <Route path="/listings/:id/edit" element={<SellBookPage />} />
            <Route path="/sales" element={<SalesPage />} />
          </Route>
          <Route element={<RequireRole user={user} role="admin" />}>
            <Route path="/admin" element={<AdminPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={checking ? <Loading /> : <Navigate to={user ? homeFor(user) : '/login'} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
