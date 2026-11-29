import { useMemo, useState } from 'react';
import ApiError from '../../../components/feedback/ApiError';
import { useReturnBorrowingCopy, useReturnPreview, useStaffBorrowings } from '../hooks/useStaffCirculation';
import styles from './ReturnsReceptionPage.module.css';
import { borrowingsApi } from '../api/borrowingsApi';

const CONDITIONS = [['New', 'Mới'], ['Good', 'Tốt'], ['Worn', 'Cũ / hao mòn'], ['Damaged', 'Hư hỏng'], ['Lost', 'Mất']];
const EMPTY_BORROWINGS = [];
const todayLocal = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const date = (value) => value ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('vi-VN') : '—';
const money = (value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value ?? 0);
const shortId = (id) => String(id ?? '').slice(0, 8).toUpperCase();
const lateDays = (dueDate) => {
  if (!dueDate) return 0;
  const dueTime = Date.parse(`${String(dueDate).slice(0, 10)}T00:00:00Z`);
  const todayTime = Date.parse(`${todayLocal()}T00:00:00Z`);
  return Number.isFinite(dueTime) && Number.isFinite(todayTime)
    ? Math.max(0, Math.floor((todayTime - dueTime) / 86400000))
    : 0;
};
const statusLabel = (detail) => detail.returnDate ? 'Đã trả' : lateDays(detail.dueDate) ? 'Quá hạn' : 'Đang mượn';
const chargeLabel = (type) => ({ Overdue: 'Quá hạn', Damaged: 'Hư hỏng', Lost: 'Mất sách' })[type] || type;

function ReturnDialog({ target, onClose, onSuccess }) {
  const [condition, setCondition] = useState('Good');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentReceived, setPaymentReceived] = useState(false);
  const [vnPayPending, setVnPayPending] = useState(false);
  const [vnPayError, setVnPayError] = useState(null);
  const [transactionCode] = useState(() => `RET-${globalThis.crypto?.randomUUID?.().replaceAll('-', '').slice(0, 24).toUpperCase() || `${Date.now()}`}`);
  const preview = useReturnPreview(target.borrowing.id, [{ borrowingDetailId: target.detail.id, condition }]);
  const returnCopy = useReturnBorrowingCopy();
  const itemPreview = preview.data?.items?.find((item) => item.borrowingDetailId === target.detail.id);

  async function submit(event) {
    event.preventDefault();
    if (!itemPreview || preview.isFetching || preview.error || itemPreview.requiresManualAssessment || itemPreview.hasPendingVnPay || returnCopy.isPending || (itemPreview.totalAmount > 0 && paymentMethod !== 'VNPay' && !paymentReceived)) return;
    if (itemPreview.totalAmount > 0 && paymentMethod === 'VNPay') {
      setVnPayPending(true); setVnPayError(null);
      try {
        const result = await borrowingsApi.startVnPayReturn(target.borrowing.id, target.detail.bookCopyId, { condition, note: note.trim() || null });
        window.location.assign(result.paymentUrl);
      } catch (error) { setVnPayError(error); setVnPayPending(false); }
      return;
    }
    try {
      const charge = Number(itemPreview.totalAmount || 0);
      await returnCopy.mutateAsync({ borrowingId: target.borrowing.id, bookCopyId: target.detail.bookCopyId, payload: {
        condition,
        note: note.trim() || null,
        ...(charge > 0 ? { paymentAmount: charge, paymentMethod, transactionCode } : {}),
      } });
      onSuccess();
    } catch { /* Keep the form and backend error visible for correction or retry. */ }
  }

  return <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !returnCopy.isPending) onClose(); }}>
    <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="return-title">
      <button className={styles.close} type="button" onClick={onClose} disabled={returnCopy.isPending} aria-label="Đóng">×</button>
      <p className={styles.eyebrow}>NHẬN TRẢ BẢN SAO</p><h2 id="return-title">Xác nhận tình trạng sách</h2>
      <div className={styles.dialogBook}><strong>{target.detail.bookTitle || 'Tên sách chưa có'}</strong><span>Mã bản sao · {target.detail.copyCode || '—'}</span><span>Phiếu {shortId(target.borrowing.id)} · Hạn trả {date(target.detail.dueDate)}</span>
        {lateDays(target.detail.dueDate) > 0 && <b>Quá hạn {lateDays(target.detail.dueDate)} ngày</b>}
      </div>
      <form onSubmit={submit}>
        <label className={styles.field}>Tình trạng khi nhận<select value={condition} onChange={(event) => setCondition(event.target.value)} disabled={returnCopy.isPending}>{CONDITIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className={styles.field}>Ghi chú <span>{note.length}/500</span><textarea rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} disabled={returnCopy.isPending} placeholder="Ghi nhận tình trạng hoặc lưu ý…" /></label>
        <section className={styles.preview} aria-live="polite"><p className={styles.eyebrow}>TIỀN PHẠT DỰ KIẾN</p>
          {preview.isPending || preview.isFetching ? <strong>Đang tính theo chính sách…</strong> : preview.error ? <><strong>Không tải được xem trước</strong><ApiError error={preview.error} onRetry={() => preview.refetch()} /></> : itemPreview ? <><strong>{itemPreview.totalAmount > 0 ? money(itemPreview.totalAmount) : itemPreview.requiresManualAssessment ? 'Cần đánh giá thủ công' : money(0)}</strong>{itemPreview.overdueDays > 0 && <span>Quá hạn {itemPreview.overdueDays} ngày</span>}{itemPreview.charges?.length ? itemPreview.charges.map((charge) => <span key={charge.fineType}>{chargeLabel(charge.fineType)} · {money(charge.amount)}</span>) : !itemPreview.requiresManualAssessment && <span>Không phát sinh khoản phạt theo policy hiện hành.</span>}{itemPreview.requiresManualAssessment && <span>Thiếu policy cho một khoản; các khoản cần đánh giá sẽ được hệ thống ghi nhận.</span>}</> : <strong>Đang cập nhật…</strong>}
        </section>
        {itemPreview?.hasPendingVnPay && <p role="status">Giao dịch VNPay đang chờ xác nhận. Chưa thể thu tiền bằng phương thức khác cho bản sao này.</p>}
        {itemPreview?.totalAmount > 0 && !itemPreview.requiresManualAssessment && <section className={styles.paymentPanel} aria-label="Thu tiền phạt trước khi hoàn tất nhận trả"><strong>Thu đủ tiền phạt trước khi xác nhận trả</strong><span>Ghi nhận thanh toán toàn bộ khoản phát sinh: {money(itemPreview.totalAmount)}.</span><label className={styles.field}>Phương thức thanh toán<select value={paymentMethod} onChange={(event) => { setPaymentMethod(event.target.value); setPaymentReceived(false); }} disabled={returnCopy.isPending || vnPayPending || itemPreview.hasPendingVnPay}><option value="Cash">Tiền mặt</option><option value="VNPay">VNPay</option></select></label>{paymentMethod === 'VNPay' ? <small>Sau khi VNPay xác nhận thanh toán, hệ thống sẽ tự động hoàn tất nhận trả.</small> : <><label className={styles.field}>Mã giao dịch / biên nhận<input value={transactionCode} readOnly aria-readonly="true" /></label><label className={styles.paymentConfirmation}><input type="checkbox" checked={paymentReceived} onChange={(event) => setPaymentReceived(event.target.checked)} disabled={returnCopy.isPending || itemPreview.hasPendingVnPay} /><span>Tôi xác nhận đã nhận đủ {money(itemPreview.totalAmount)} từ bạn đọc.</span></label><small>Mã được tạo cho biên nhận tại quầy. Hệ thống chỉ hoàn tất nhận trả khi ghi nhận đủ số tiền này.</small></>}</section>}
        {vnPayError && <ApiError error={vnPayError} />}
        {returnCopy.error && <ApiError error={returnCopy.error} />}
        <div className={styles.dialogActions}><button type="button" className={styles.cancel} onClick={onClose} disabled={returnCopy.isPending || vnPayPending}>Hủy</button><button type="submit" className={styles.confirm} disabled={!itemPreview || preview.isFetching || preview.isPending || preview.error || itemPreview?.requiresManualAssessment || itemPreview?.hasPendingVnPay || (itemPreview?.totalAmount > 0 && paymentMethod !== 'VNPay' && !paymentReceived) || returnCopy.isPending || vnPayPending}>{vnPayPending ? 'Đang chuyển đến VNPay…' : returnCopy.isPending ? 'Đang thu tiền và ghi nhận…' : itemPreview?.totalAmount > 0 && paymentMethod === 'VNPay' ? 'Thanh toán VNPay' : itemPreview?.totalAmount > 0 ? 'Thu tiền & xác nhận trả' : 'Xác nhận nhận trả'}</button></div>
      </form>
    </section>
  </div>;
}

function BorrowingDetailPanel({ borrowing, details, onReturn }) {
  const outstandingDetails = useMemo(() => details.filter((detail) => !detail.returnDate), [details]);
  const previewItems = useMemo(() => outstandingDetails.map((detail) => ({
    borrowingDetailId: detail.id,
    condition: 'Good',
  })), [outstandingDetails]);
  const preview = useReturnPreview(borrowing.id, previewItems);
  const estimates = new Map((preview.data?.items ?? []).map((item) => [item.borrowingDetailId, item]));

  return <div className={styles.detailPanel}>
    <div className={styles.readerInfo}><span>Độc giả</span><strong>{borrowing.borrowerName || 'Chưa có tên'}</strong><small>Mã bạn đọc · {shortId(borrowing.userId)}</small></div>
    <div className={styles.copyList}>{details.map((detail) => {
      const returned = Boolean(detail.returnDate);
      const overdue = !returned && lateDays(detail.dueDate) > 0;
      const estimate = estimates.get(detail.id);
      const fineLabel = preview.isPending || preview.isFetching
        ? 'Đang tính tiền phạt…'
        : preview.error
          ? 'Không tải được tiền phạt'
          : estimate?.requiresManualAssessment
            ? 'Cần đánh giá thủ công'
            : `Phạt dự kiến: ${money(estimate?.totalAmount ?? 0)}`;

      return <div className={styles.copyRow} key={detail.id}>
        <div className={styles.bookTitle}>{detail.coverImageUrl ? <img src={detail.coverImageUrl} alt="" /> : <span className={styles.coverFallback} aria-hidden="true">▤</span>}<span><strong>{detail.bookTitle || 'Tên sách chưa có'}</strong><small>Mã bản sao · {detail.copyCode || '—'}</small></span></div>
        <div className={styles.dueDate}><small>Hạn trả</small><strong>{date(detail.dueDate)}</strong>{overdue && <small>{fineLabel}</small>}</div>
        <span className={`${styles.copyStatus} ${returned ? styles.returned : overdue ? styles.overdue : styles.borrowed}`}>{statusLabel(detail)}{overdue ? ` · ${lateDays(detail.dueDate)} ngày` : ''}</span>
        {!returned && <button type="button" className={styles.returnButton} onClick={() => onReturn({ borrowing, detail })}>Nhận trả</button>}
        {returned && <span className={styles.returnDate}>Đã nhận {date(detail.returnDate)}</span>}
      </div>;
    })}</div>
  </div>;
}

export default function ReturnsReceptionPage() {
  const [copyInput, setCopyInput] = useState('');
  const [borrowingInput, setBorrowingInput] = useState('');
  const [lateFilter, setLateFilter] = useState('open');
  const [query, setQuery] = useState({ copy: '', borrowing: '' });
  const [expandedId, setExpandedId] = useState(null);
  const [target, setTarget] = useState(null);
  const [notice, setNotice] = useState('');
  const borrowings = useStaffBorrowings();
  const allBorrowings = borrowings.data ?? EMPTY_BORROWINGS;
  const allCopies = useMemo(() => allBorrowings.flatMap((borrowing) => (borrowing.details ?? []).map((detail) => ({ borrowing, detail }))), [allBorrowings]);
  const openCopies = useMemo(() => allCopies.filter(({ detail }) => !detail.returnDate), [allCopies]);
  const overdueCopies = openCopies.filter(({ detail }) => lateDays(detail.dueDate) > 0).length;
  const openBorrowings = new Set(openCopies.map(({ borrowing }) => borrowing.id)).size;
  const returnedCopies = allBorrowings.reduce((sum, borrowing) => sum + (borrowing.details ?? []).filter((detail) => detail.returnDate).length, 0);
  const filtered = useMemo(() => (lateFilter === 'all' ? allCopies : openCopies).filter(({ borrowing, detail }) => {
    const copyTerm = query.copy.trim().toLocaleLowerCase();
    const borrowTerm = query.borrowing.trim().toLocaleLowerCase();
    const copyMatch = !copyTerm || String(detail.copyCode ?? '').toLocaleLowerCase().includes(copyTerm);
    const borrowingMatch = !borrowTerm || [borrowing.id, shortId(borrowing.id), borrowing.borrowerName, borrowing.userId].some((value) => String(value ?? '').toLocaleLowerCase().includes(borrowTerm));
    const overdue = !detail.returnDate && lateDays(detail.dueDate) > 0;
    const statusMatch = lateFilter === 'all' || (lateFilter === 'overdue' && overdue) || (lateFilter === 'current' && !detail.returnDate && !overdue) || lateFilter === 'open';
    return copyMatch && borrowingMatch && statusMatch;
  }), [allCopies, openCopies, lateFilter, query]);
  const groups = useMemo(() => {
    const map = new Map();
    filtered.forEach((item) => {
      const id = item.borrowing.id;
      if (!map.has(id)) map.set(id, { borrowing: item.borrowing, copies: [] });
      map.get(id).copies.push(item.detail);
    });
    return [...map.values()].sort((a, b) => {
      const aLate = Math.max(0, ...a.copies.filter((detail) => !detail.returnDate).map((detail) => lateDays(detail.dueDate)));
      const bLate = Math.max(0, ...b.copies.filter((detail) => !detail.returnDate).map((detail) => lateDays(detail.dueDate)));
      const aBorrowDate = Date.parse(a.borrowing.borrowDate || '') || 0;
      const bBorrowDate = Date.parse(b.borrowing.borrowDate || '') || 0;
      return bLate - aLate || aBorrowDate - bBorrowDate;
    });
  }, [filtered]);

  function submitSearch(event) {
    event.preventDefault(); setNotice(''); setExpandedId(null);
    setQuery({ copy: copyInput, borrowing: borrowingInput });
  }

  return <main className={styles.page}>
    <header className={styles.header}><div><p className={styles.breadcrumb}>Thủ thư <span>/</span> Nhận trả sách</p><h1>Nhận trả sách</h1><p>Quản lý phiếu mượn, kiểm tra tình trạng và ghi nhận trả sách.</p></div><span className={styles.headerIcon} aria-hidden="true">↩</span></header>
    {notice && <div className={styles.notice} role="status">{notice}</div>}
    <section className={styles.searchCard} aria-label="Tìm bản sao hoặc phiếu mượn"><div className={styles.cardHeading}><div><p className={styles.eyebrow}>TRA CỨU TẠI QUẦY</p><h2>Tìm nội dung cần nhận trả</h2></div><span>Nhập mã thủ công hoặc quét bằng thiết bị</span></div>
      <form className={styles.searchForm} onSubmit={submitSearch}><label className={styles.field}>Mã bản sao<input value={copyInput} onChange={(event) => setCopyInput(event.target.value)} placeholder="Nhập hoặc quét mã bản sao" autoComplete="off" /></label><span className={styles.or}>hoặc</span><label className={styles.field}>Mã phiếu / tên độc giả<input value={borrowingInput} onChange={(event) => setBorrowingInput(event.target.value)} placeholder="Tìm theo mã phiếu hoặc tên độc giả" autoComplete="off" /></label><button className={styles.searchButton} type="submit">Tìm kiếm</button></form>
      <p className={styles.searchHint}>Nhấn Enter sau khi nhập mã; tìm kiếm áp dụng đồng thời cho cả hai trường nếu đã điền.</p>
    </section>
    <section className={styles.stats} aria-label="Thống kê nhận trả"><article><span>Bản sao đang mượn</span><strong>{borrowings.isPending ? '—' : openCopies.length}</strong><small>Trong dữ liệu đã tải</small></article><article className={styles.statOverdue}><span>Bản sao quá hạn</span><strong>{borrowings.isPending ? '—' : overdueCopies}</strong><small>Cần kiểm tra tiền phạt</small></article><article className={styles.statReturned}><span>Bản sao đã trả</span><strong>{borrowings.isPending ? '—' : returnedCopies}</strong><small>Lịch sử trong dữ liệu đã tải</small></article><article><span>Phiếu đang xử lý</span><strong>{borrowings.isPending ? '—' : openBorrowings}</strong><small>Còn ít nhất một bản chưa trả</small></article></section>
    <section className={styles.listCard} aria-labelledby="borrowing-list-heading"><div className={styles.listHeading}><div><p className={styles.eyebrow}>DANH SÁCH NGHIỆP VỤ</p><h2 id="borrowing-list-heading">Phiếu mượn cần xử lý</h2><p className={styles.overdueHint}>Phiếu quá hạn được ưu tiên hiển thị ở đầu danh sách.</p></div><span>{borrowings.isPending ? 'Đang tải…' : `${groups.length} phiếu · ${filtered.length} ${lateFilter === 'all' ? 'bản sao' : 'bản chưa trả'}`}</span></div>
      <div className={styles.listFilters}><label className={styles.field}>Tình trạng hạn trả<select value={lateFilter} onChange={(event) => setLateFilter(event.target.value)}><option value="open">Tất cả bản chưa trả</option><option value="overdue">Chỉ quá hạn</option><option value="current">Chưa đến hạn</option><option value="all">Tất cả bản sao trong phiếu</option></select></label><span>{overdueCopies} bản sao đang quá hạn</span></div>
      {borrowings.error && <ApiError error={borrowings.error} onRetry={() => borrowings.refetch()} />}
      {borrowings.isPending && <div className={styles.state}>Đang tải danh sách phiếu mượn…</div>}
      {!borrowings.isPending && !borrowings.error && groups.length === 0 && <div className={styles.state}>{allCopies.length ? 'Không tìm thấy phiếu hoặc bản sao phù hợp.' : 'Không có bản sao trong các phiếu mượn.'}</div>}
      {!borrowings.isPending && groups.length > 0 && <div className={styles.borrowingList}>{groups.map(({ borrowing, copies }) => {
        const details = borrowing.details ?? [];
        const returnedCount = details.filter((detail) => detail.returnDate).length;
        const outstandingCount = details.length - returnedCount;
        const isExpanded = expandedId === borrowing.id;
        const maxLateDays = Math.max(0, ...copies.filter((detail) => !detail.returnDate).map((detail) => lateDays(detail.dueDate)));
        return <article className={styles.borrowingCard} key={borrowing.id}><button type="button" className={styles.borrowingSummary} aria-expanded={isExpanded} onClick={() => setExpandedId(isExpanded ? null : borrowing.id)}>
          <span className={styles.expandIcon}>{isExpanded ? '−' : '+'}</span><span className={styles.borrowingIdentity}><strong>Phiếu {shortId(borrowing.id)}</strong><small>{borrowing.borrowerName || `Độc giả ${shortId(borrowing.userId)}`}</small></span><span className={styles.dateBlock}><small>Ngày mượn</small><strong>{date(borrowing.borrowDate)}</strong></span><span className={styles.countBlock}><small>Bản sao</small><strong>{details.length}</strong></span><span className={styles.countBlock}><small>Đã trả</small><strong>{returnedCount}/{details.length}</strong></span><span className={styles.countBlock}><small>Chưa trả</small><strong>{outstandingCount}</strong></span><span className={`${styles.statusBadge} ${maxLateDays ? styles.lateBadge : ''}`}>{maxLateDays ? `QUÁ HẠN · ${maxLateDays} ngày` : borrowing.status || 'Đang xử lý'}</span><span className={styles.viewAction}>Chi tiết <span aria-hidden="true">⌄</span></span>
        </button>
        {isExpanded && <BorrowingDetailPanel borrowing={borrowing} details={details} onReturn={setTarget} />}
        </article>;
      })}</div>}
    </section>
    {target && <ReturnDialog target={target} onClose={() => setTarget(null)} onSuccess={() => { setTarget(null); setNotice(`Đã nhận trả bản ${target.detail.copyCode || 'sách'} của phiếu ${shortId(target.borrowing.id)}. Hệ thống đã đánh giá tiền phạt theo policy.`); }} />}
  </main>;
}
