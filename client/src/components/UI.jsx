import { imageUrl, money } from '../api';

export function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Notice({ error, success }) {
  if (!error && !success) return null;
  return (
    <div className={`notice ${error ? 'notice-error' : 'notice-success'}`} role="status">
      {error || success}
    </div>
  );
}

export function BookCover({ image, title, className = '' }) {
  return (
    <div className={`book-cover ${className}`}>
      {image ? (
        <img src={imageUrl(image)} alt={title || 'Book cover'} />
      ) : (
        <span>No cover</span>
      )}
    </div>
  );
}

export function Pager({ page, pages, onPageChange }) {
  if (!pages || pages < 2) return null;
  return (
    <nav className="pager" aria-label="Pagination">
      <button className="button button-outline" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Previous
      </button>
      <span>Page {page} of {pages}</span>
      <button className="button button-outline" disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
        Next
      </button>
    </nav>
  );
}

export function Money({ value }) {
  return <span className="price">{money(value)}</span>;
}

export function Loading() {
  return <div className="loading-state">Loading…</div>;
}
