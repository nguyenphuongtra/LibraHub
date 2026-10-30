import { getApiError } from '../../utils/getApiError';

export default function ApiError({ error, onRetry }) {
  if (!error) return null;
  const details = error.apiError ?? getApiError(error);
  if (details.isCanceled) return null;
  return (
    <div role="alert">
      <p>{details.message}</p>
      {Object.entries(details.errors).map(([field, messages]) => (
        <p key={field}>{field}: {Array.isArray(messages) ? messages.join(' ') : String(messages)}</p>
      ))}
      {onRetry && <button type="button" onClick={onRetry}>Tải lại</button>}
    </div>
  );
}
