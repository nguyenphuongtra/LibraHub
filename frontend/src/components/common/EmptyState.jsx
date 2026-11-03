export default function EmptyState({ title = 'Chưa có dữ liệu', description, action, icon, className = '' }) {
  return (
    <div className={['lh-empty', className].filter(Boolean).join(' ')} role="status">
      {icon}
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}
