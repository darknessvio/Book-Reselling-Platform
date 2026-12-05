import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage, fieldErrors } from '../api';
import { Notice } from '../components/UI';

const EMPTY_REGISTER = {
  name: '',
  email: '',
  login_id: '',
  password: '',
  confirm_password: '',
  phone: '',
  address: '',
};

function Field({ label, name, value, onChange, error, type = 'text', autoComplete, required = true }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        value={value ?? ''}
        onChange={onChange}
        autoComplete={autoComplete}
        required={required}
        aria-invalid={Boolean(error)}
      />
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export default function Auth({ mode, onLogin, initialError = '' }) {
  const isRegister = mode === 'register';
  const [form, setForm] = useState(isRegister ? EMPTY_REGISTER : { login_id: '', password: '' });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(initialError);
  const [noticeError, setNoticeError] = useState(Boolean(initialError));
  const [submitting, setSubmitting] = useState(false);

  const change = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
    setNotice('');
    setNoticeError(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});
    setNotice('');
    setNoticeError(false);
    try {
      if (isRegister) {
        await api.post('/auth/register', form);
        setNotice('Your account is ready. Sign in with your login ID and password.');
        setForm(EMPTY_REGISTER);
      } else {
        const { data } = await api.post('/auth/login', form);
        onLogin(data);
      }
    } catch (error) {
      const fields = fieldErrors(error);
      setErrors(fields);
      setNotice(Object.keys(fields).length ? 'Please fix the highlighted fields.' : errorMessage(error));
      setNoticeError(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand brand-auth" to="/login">
          <span className="brand-mark">B</span>
          <span>Book Nook</span>
        </Link>
        <p className="eyebrow">{isRegister ? 'Join the community' : 'Welcome back'}</p>
        <h1>{isRegister ? 'Create your account' : 'Sign in'}</h1>
        <p className="page-description">
          {isRegister
            ? 'Buy and sell pre-loved books in one place.'
            : 'Sign in to browse books, manage your cart, and more.'}
        </p>

        {notice && <Notice error={noticeError ? notice : ''} success={!noticeError ? notice : ''} />}

        <form className="form-stack" onSubmit={submit}>
          {isRegister ? (
            <>
              <Field label="Full name" name="name" value={form.name} onChange={change} error={errors.name} autoComplete="name" />
              <Field label="Email" name="email" type="email" value={form.email} onChange={change} error={errors.email} autoComplete="email" />
              <Field label="Login ID" name="login_id" value={form.login_id} onChange={change} error={errors.login_id} autoComplete="username" />
              <Field label="Phone number" name="phone" type="tel" value={form.phone} onChange={change} error={errors.phone} autoComplete="tel" />
              <Field label="Address" name="address" value={form.address} onChange={change} error={errors.address} autoComplete="street-address" />
              <Field label="Password" name="password" type="password" value={form.password} onChange={change} error={errors.password} autoComplete="new-password" />
              <Field label="Confirm password" name="confirm_password" type="password" value={form.confirm_password} onChange={change} error={errors.confirm_password} autoComplete="new-password" />
              <p className="form-hint">Use at least 8 characters with a letter and a number.</p>
            </>
          ) : (
            <>
              <Field label="Login ID" name="login_id" value={form.login_id} onChange={change} error={errors.login_id} autoComplete="username" />
              <Field label="Password" name="password" type="password" value={form.password} onChange={change} error={errors.password} autoComplete="current-password" />
            </>
          )}
          <button className="button button-primary button-wide" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : 'New to Book Nook?'}{' '}
          <Link to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </section>
    </main>
  );
}
