import { useMemo, useState } from 'react';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import ApiError from '../../../components/feedback/ApiError';
import { useAuditLog, useAuditLogs } from '../hooks/useAuditLogs';
import styles from '../../management/pages/ManagementPages.module.css';
import { ViewIcon } from '../../../components/ui/icons';

const pageSize = 20;
const dateTime = (value) => value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'medium' }).format(new Date(value)) : '—';
const array = (value) => value?.items ?? [];
const sensitive = /password(hash|salt)?|refresh.?token|access.?token|token|secret|credential/i;

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([key]) => !sensitive.test(key)).map(([key, nested]) => [key, redact(nested)]));
  }
  return value;
}

function safeValue(value) {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    return redact(parsed);
  } catch { return 'Không thể phân tích dữ liệu JSON đã lưu.'; }
}

function ValueView({ title, value }) {
  const clean = safeValue(value);
  if (!clean || (typeof clean === 'object' && Object.keys(clean).length === 0)) return <section><h3>{title}</h3><p>Không có dữ liệu</p></section>;
  if (typeof clean !== 'object') return <section><h3>{title}</h3><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{String(clean)}</pre></section>;
  return <section><h3>{title}</h3><dl style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, .7fr) 2fr', gap: '7px 12px', margin: 0 }}>{Object.entries(clean).map(([key, value]) => <div key={key} style={{ display: 'contents' }}><dt style={{ color: '#718096', fontSize: 12 }}>{key}</dt><dd style={{ margin: 0, fontSize: 12, overflowWrap: 'anywhere' }}>{value == null ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value)}</dd></div>)}</dl></section>;
}

function AuditDetail({ id, onClose }) {
  const detail = useAuditLog(id); const log = detail.data;
  return <div className={styles.modalBackdrop}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="audit-detail-title"><h2 id="audit-detail-title">Chi tiết nhật ký</h2>{detail.isPending ? <div className={styles.loading}>Đang tải chi tiết…</div> : detail.error ? <ApiError error={detail.error} onRetry={() => detail.refetch()} /> : <div style={{ display: 'grid', gap: 16 }}>
    <div className={styles.summary}><div className={styles.metric}><small>Thao tác</small><strong style={{ fontSize: 15 }}>{log.action}</strong></div><div className={styles.metric}><small>Thời điểm</small><strong style={{ fontSize: 14 }}>{dateTime(log.timestamp)}</strong></div></div>
    <div className={styles.panel} style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}><div><small>Actor ID</small><div style={{ overflowWrap: 'anywhere' }}>{log.userId || 'System / không xác định'}</div></div><div><small>Địa chỉ IP</small><div>{log.ipAddress || '—'}</div></div><div><small>Đối tượng</small><div>{log.entityName}</div></div><div><small>Target ID</small><div style={{ overflowWrap: 'anywhere' }}>{log.entityId}</div></div></div>
    <ValueView title="Giá trị cũ" value={log.oldValue} /><ValueView title="Giá trị mới" value={log.newValue} />
    </div>}<div className={styles.formActions}><button className={styles.quietButton} onClick={onClose}>Đóng</button></div></section></div>;
}

export default function AuditLogsPage() {
  const [form, setForm] = useState({ userId: '', action: '', entityName: '', from: '', to: '' }); const [page, setPage] = useState(1); const [selected, setSelected] = useState('');
  const filters = useMemo(() => ({ page, pageSize, userId: form.userId.trim() || undefined, action: form.action.trim() || undefined, entityName: form.entityName.trim() || undefined, from: form.from ? new Date(`${form.from}T00:00:00`).toISOString() : undefined, to: form.to ? new Date(`${form.to}T23:59:59.999`).toISOString() : undefined }), [form, page]);
  const query = useAuditLogs(filters); const logs = array(query.data);
  const update = (key, value) => { setForm((current) => ({ ...current, [key]: value })); setPage(1); };
  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>QUẢN TRỊ HỆ THỐNG</span><h1>Nhật ký hoạt động</h1><p>Lịch sử thay đổi được ghi nhận tự động trong hệ thống.</p></div></header>
    <section className={styles.filters} aria-label="Lọc audit logs"><label className={styles.field}>User ID<input value={form.userId} onChange={(e) => update('userId', e.target.value)} placeholder="GUID người thao tác" /></label><label className={styles.field}>Action<input value={form.action} onChange={(e) => update('action', e.target.value)} placeholder="Modified, Added…" /></label><label className={styles.field}>Entity<input value={form.entityName} onChange={(e) => update('entityName', e.target.value)} placeholder="Fine, Borrowing…" /></label><label className={styles.field}>Từ ngày<input type="date" value={form.from} onChange={(e) => update('from', e.target.value)} /></label><label className={styles.field}>Đến ngày<input type="date" min={form.from || undefined} value={form.to} onChange={(e) => update('to', e.target.value)} /></label></section>
    {query.error ? <ApiError error={query.error} onRetry={() => query.refetch()} /> : query.isPending ? <div className={styles.loading} aria-busy="true">Đang tải nhật ký…</div> : logs.length === 0 ? <EmptyState title="Không có nhật ký phù hợp" description="Thử điều chỉnh bộ lọc hoặc khoảng thời gian." /> : <>
      <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Thời gian</th><th>Người thao tác</th><th>Action</th><th>Entity</th><th>Target ID</th><th>IP</th><th></th></tr></thead><tbody>{logs.map((log) => <tr key={log.id}><td>{dateTime(log.timestamp)}</td><td>{log.userId || 'System'}<small>{log.userId ? `ID ${log.userId}` : 'Không có actor'}</small></td><td><span className={styles.badge}>{log.action}</span></td><td>{log.entityName}</td><td>{log.entityId}</td><td>{log.ipAddress || '—'}</td><td><button type="button" className={styles.iconAction} aria-label={`Chi tiết nhật ký ${log.action}`} title="Chi tiết" onClick={() => setSelected(log.id)}><ViewIcon /></button></td></tr>)}</tbody></table></div>
      <Pagination page={query.data.pageNumber ?? page} pageCount={query.data.totalPages ?? 0} from={query.data.totalCount ? (page - 1) * pageSize + 1 : 0} to={Math.min(page * pageSize, query.data.totalCount ?? 0)} total={query.data.totalCount ?? 0} pageSize={pageSize} pageSizes={[20, 50]} itemLabel="nhật ký" sizeLabel="nhật ký / trang" onPageChange={setPage} onPageSizeChange={() => setPage(1)} />
    </>}
    {selected && <AuditDetail id={selected} onClose={() => setSelected('')} />}
  </main>;
}
