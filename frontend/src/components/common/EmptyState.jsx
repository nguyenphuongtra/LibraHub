export default function EmptyState({ title = 'Chưa có dữ liệu', description, action }) {
  return <div className="lh-empty" role="status"><strong>{title}</strong>{description && <p>{description}</p>}{action}</div>;
}
