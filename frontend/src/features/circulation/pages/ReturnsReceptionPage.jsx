import { useMemo, useState } from 'react';
import ApiError from '../../../components/feedback/ApiError';
import { useReturnBorrowingCopy, useReturnPreview, useStaffBorrowings } from '../hooks/useStaffCirculation';
import styles from './ReturnsReceptionPage.module.css';

const CONDITIONS = [
  ['New', 'Mới'],
  ['Good', 'Bình thường'],
  ['Worn', 'Sờn / cũ'],
  ['Damaged', 'Hư hỏng'],
  ['Lost', 'Mất'],
];
const dateOnlyToday = () => new Date().toISOString().slice(0, 10);
const date = (value) => value ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('vi-VN') : '—';
const money = (value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value ?? 0);
const shortId = (id) => String(id ?? '').slice(0, 8).toUpperCase();
const fineLabel = (type) => ({ Overdue: 'Quá hạn', Damaged: 'Hư hỏng', Lost: 'Mất sách' })[type] || type;

export default function ReturnsReceptionPage() {
  const [copyInput, setCopyInput] = useState('');
  const [borrowingInput, setBorrowingInput] = useState('');
  const [search, setSearch] = useState({ copy: '', borrowing: '' });
  const [selected, setSelected] = useState({});
  const [notice, setNotice] = useState('');
  const [returnError, setReturnError] = useState(null);
  const borrowingsQuery = useStaffBorrowings();
  const returnCopy = useReturnBorrowingCopy();
  const activeItems = useMemo(() => (borrowingsQuery.data ?? []).flatMap((borrowing) =>
    (borrowing.details ?? []).filter((detail) => !detail.returnDate).map((detail) => ({ borrowing, detail }))), [borrowingsQuery.data]);
  const filteredItems = useMemo(() => {
    const copyTerm = search.copy.trim().toLowerCase();
    const borrowingTerm = search.borrowing.trim().toLowerCase();
    return activeItems.filter(({ borrowing, detail }) => {
      const copyMatches = !copyTerm || String(detail.copyCode ?? '').toLowerCase().includes(copyTerm);
      const borrowingMatches = !borrowingTerm || [borrowing.id, shortId(borrowing.id), borrowing.borrowerName]
        .some((value) => String(value ?? '').toLowerCase().includes(borrowingTerm));
      return copyMatches && borrowingMatches;
    });
  }, [activeItems, search]);
  const selectedItems = Object.values(selected);
  const borrowingId = selectedItems[0]?.borrowing.id;
  const previewItems = selectedItems.map(({ detail, condition }) => ({ borrowingDetailId: detail.id, condition }));
  const preview = useReturnPreview(borrowingId, previewItems);
  const overdueDays = (dueDate) => Math.max(0, Math.floor((Date.parse(`${dateOnlyToday()}T00:00:00Z`) - Date.parse(`${String(dueDate).slice(0, 10)}T00:00:00Z`)) / 86400000));
  const previewByDetail = new Map((preview.data?.items ?? []).map((item) => [item.borrowingDetailId, item]));
  const totalOverdueDays = selectedItems.reduce((sum, item) => sum + overdueDays(item.detail.dueDate), 0);

  function submitSearch(event) {
    event.preventDefault();
    setSelected({});
    setReturnError(null);
    setNotice('');
    setSearch({ copy: copyInput, borrowing: borrowingInput });
  }

  function toggleItem(item, checked) {
    setNotice('');
    setReturnError(null);
    if (!checked) {
      setSelected((current) => {
        const next = { ...current };
        delete next[item.detail.id];
        return next;
      });
      return;
    }
    setSelected((current) => {
      const existing = Object.values(current);
      const sameBorrowing = !existing.length || existing[0].borrowing.id === item.borrowing.id;
      return { ...(sameBorrowing ? current : {}), [item.detail.id]: { ...item, condition: 'Good', note: '' } };
    });
  }

  function updateSelected(detailId, key, value) {
    setSelected((current) => ({ ...current, [detailId]: { ...current[detailId], [key]: value } }));
  }

  async function confirmReturns() {
    if (!selectedItems.length || returnCopy.isPending) return;
    setReturnError(null);
    let completed = 0;
    try {
      for (const item of selectedItems) {
        await returnCopy.mutateAsync({
          borrowingId: item.borrowing.id,
          bookCopyId: item.detail.bookCopyId,
          payload: { condition: item.condition, note: item.note.trim() || null },
        });
        completed += 1;
      }
      setNotice(`Đã nhận trả ${completed} bản sao. Backend đã đánh giá các khoản phạt theo policy và xử lý hàng đợi đặt trước.`);
      setSelected({});
    } catch (error) {
      setReturnError(error);
      setNotice(completed ? `Đã nhận trả ${completed}/${selectedItems.length} bản. Còn lại chưa xử lý; vui lòng kiểm tra trạng thái rồi thử lại.` : '');
      if (completed) {
        const completedIds = new Set(selectedItems.slice(0, completed).map((item) => item.detail.id));
        setSelected((current) => Object.fromEntries(Object.entries(current).filter(([id]) => !completedIds.has(id))));
      }
    }
  }

  return <div className={styles.page}>
    <header className={styles.pageHeader}>
      <div><p className={styles.breadcrumb}>Thủ thư / Nhận trả sách</p><h1>Nhận trả sách</h1><p>Quét bản sao, kiểm tra tình trạng và ghi nhận trả từng cuốn trong phiếu.</p></div>
    </header>

    {notice && <div className={styles.notice} role="status">{notice}</div>}
    {returnError && <div className={styles.error}><ApiError error={returnError} /></div>}

    <form className={styles.searchPanel} onSubmit={submitSearch}>
      <label className={styles.field} htmlFor="return-copy-search">Quét mã bản sao<input id="return-copy-search" value={copyInput} onChange={(event) => setCopyInput(event.target.value)} placeholder="Nhập mã bản sao" autoComplete="off" autoFocus /></label>
      <label className={styles.field} htmlFor="return-borrowing-search">Hoặc tìm phiếu mượn<input id="return-borrowing-search" value={borrowingInput} onChange={(event) => setBorrowingInput(event.target.value)} placeholder="Mã phiếu hoặc tên độc giả" autoComplete="off" /></label>
      <button className={styles.searchButton} type="submit" disabled={borrowingsQuery.isPending}>Tìm phiếu</button>
    </form>

    {borrowingsQuery.error && <div className={styles.error}><ApiError error={borrowingsQuery.error} onRetry={() => borrowingsQuery.refetch()} /></div>}
    {borrowingsQuery.isPending && <div className={styles.loading} role="status">Đang tải các bản sao chưa trả…</div>}
    {!borrowingsQuery.isPending && !borrowingsQuery.error && filteredItems.length === 0 && <div className={styles.empty}>Không tìm thấy bản sao đang mượn phù hợp.</div>}

    {filteredItems.length > 0 && <>
      {(filteredItems.length === 1 || search.borrowing) && <section className={styles.loanSummary}>
        <strong>PHIẾU {shortId(filteredItems[0].borrowing.id)} · {filteredItems[0].borrowing.borrowerName || 'Bạn đọc'}</strong>
        <span>Hạn trả: {date(filteredItems[0].detail.dueDate)} · Ngày mượn: {date(filteredItems[0].borrowing.borrowDate)}</span>
        {overdueDays(filteredItems[0].detail.dueDate) > 0 && <span className={styles.overdueBadge}>Quá hạn {overdueDays(filteredItems[0].detail.dueDate)} ngày</span>}
      </section>}
      {filteredItems.length > 1 && !search.borrowing && <p className={styles.resultCount}>{filteredItems.length} bản sao đang mượn</p>}

      <section className={styles.returnPanel} aria-label="Danh sách bản sao nhận trả">
        <div className={styles.tableHeader}><span>Chọn</span><span>Sách / Mã bản sao</span><span>Tình trạng khi trả</span><span>Ghi chú</span><span>Phạt dự kiến</span></div>
        {filteredItems.map(({ borrowing, detail }) => {
          const item = selected[detail.id];
          const charge = previewByDetail.get(detail.id);
          const late = overdueDays(detail.dueDate);
          return <div className={`${styles.returnRow} ${item ? styles.returnRowSelected : ''}`} key={detail.id}>
            <label className={styles.checkboxCell}><input type="checkbox" checked={Boolean(item)} onChange={(event) => toggleItem({ borrowing, detail }, event.target.checked)} aria-label={`Chọn trả ${detail.copyCode || 'bản sao'}`} /></label>
            <div className={styles.bookCell}><strong>{detail.bookTitle || 'Tên sách chưa có'}</strong><span>{detail.copyCode || 'Chưa có mã bản sao'} · Phiếu {shortId(borrowing.id)}</span>{late > 0 && <small className={styles.overdueText}>Quá hạn {late} ngày</small>}</div>
            <label className={styles.rowField}>Tình trạng khi trả<select disabled={!item} value={item?.condition ?? 'Good'} onChange={(event) => updateSelected(detail.id, 'condition', event.target.value)}>{CONDITIONS.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
            <label className={styles.rowField}>Ghi chú<input disabled={!item} value={item?.note ?? ''} maxLength={500} onChange={(event) => updateSelected(detail.id, 'note', event.target.value)} placeholder="Ghi chú khi nhận trả" /></label>
            <div className={styles.fineCell}>
              {!item ? '—' : preview.isFetching ? 'Đang tính…' : preview.error ? 'Không tính được' : charge?.requiresManualAssessment ? 'Cần đánh giá' : charge?.totalAmount ? money(charge.totalAmount) : 'Không phát sinh'}
              {item && charge?.charges?.map((fine) => <small key={fine.fineType}>{fineLabel(fine.fineType)}: {money(fine.amount)}</small>)}
            </div>
          </div>;
        })}
        <p className={styles.conditionHint}>Tình trạng và ghi chú chỉ áp dụng cho các bản sao đã chọn. Mỗi lần xác nhận chỉ nhận các bản sao thuộc cùng một phiếu.</p>
        {preview.error && <div className={styles.error}><ApiError error={preview.error} onRetry={() => preview.refetch()} /></div>}
        <div className={styles.fineSummary}>
          {!selectedItems.length ? <><strong>Chọn bản sao để xem phạt dự kiến</strong><span>Backend sẽ tính theo chính sách hiệu lực khi bạn chọn bản cần nhận trả.</span></> : preview.data?.requiresManualAssessment ? <><strong>Cần đánh giá thủ công</strong><span>Thiếu chính sách phạt hiệu lực cho một hoặc nhiều tình trạng trả.</span></> : <><strong>Phạt dự kiến: {money(preview.data?.totalAmount)}</strong><span>{selectedItems.length} bản được chọn{totalOverdueDays ? ` · ${totalOverdueDays} ngày trễ cộng dồn` : ''}. Mức phạt được tính từ policy đang hiệu lực.</span></>}
        </div>
        <div className={styles.backendNotice}>Sau khi xác nhận, backend sẽ ghi nhận trả, đánh giá phí theo policy và cập nhật hàng đợi đặt trước. Thu tiền được thực hiện tại nghiệp vụ tài chính.</div>
        <footer className={styles.returnFooter}>
          <strong>{selectedItems.length ? `Đã chọn ${selectedItems.length} / ${preview.isFetching ? 'Đang tính phạt…' : money(preview.data?.totalAmount)}` : 'Chưa chọn bản sao nào'}</strong>
          <button type="button" className={styles.confirmButton} disabled={!selectedItems.length || returnCopy.isPending || preview.isFetching || Boolean(preview.error)} onClick={confirmReturns}>{returnCopy.isPending ? 'Đang ghi nhận trả…' : 'Xác nhận nhận trả'}</button>
        </footer>
      </section>
    </>}
  </div>;
}