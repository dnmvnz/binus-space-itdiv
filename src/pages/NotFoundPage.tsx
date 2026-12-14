import { useNavigate } from 'react-router';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="page-container not-found-page">
      <div className="not-found-card">
        <div className="not-found-code">404</div>
        <h1>Page not found</h1>
        <p className="muted-text">
          The page you&apos;re looking for doesn&apos;t exist.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate('/rooms')}
        >
          Go to Rooms
        </button>
      </div>
    </div>
  );
}
