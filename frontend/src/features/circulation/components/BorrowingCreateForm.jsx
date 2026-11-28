import { useState } from 'react';
import ApiError from '../../../components/feedback/ApiError';
import { useCreateStaffBorrowing, useStaffBookCopies, useStaffBookSearch, useStaffMembers } from '../hooks/useStaffCirculation';
import styles from './BorrowingCreateForm.module.css';

const isActive = (status) => status === 0 || status === 'Active';
const formatDate = (value) => value ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('vi-VN') : 'Hệ thống sẽ tính theo chính sách';
const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

function printBorrowingSlip(snapshot) {
  if (!snapshot) return;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('title', 'Phiếu mượn');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const borrowing = snapshot.borrowing;
  const details = borrowing?.details?.length
    ? borrowing.details
    : snapshot.copies.map((copy) => ({
      copyCode: copy.copyCode,
      bookTitle: copy.bookTitle,
      locationCode: copy.locationCode,
      conditionOnBorrow: copy.condition,
    }));

  const rows = details.map((detail, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(detail.bookTitle || detail.title || 'Không có tên sách')}</td>
      <td>${escapeHtml(detail.copyCode || '—')}</td>
      <td>${escapeHtml(detail.locationCode || '—')}</td>
    </tr>`).join('');

  const borrowingCode = borrowing?.id ? String(borrowing.id).slice(0, 8).toUpperCase() : '—';
  const memberCode = snapshot.member?.userCode || '—';
  const memberName = snapshot.member?.fullName || borrowing?.borrowerName || '—';
  const memberContact = [snapshot.member?.email, snapshot.member?.phoneNumber].filter(Boolean).join(' · ') || '—';
  const borrowDate = formatDate(borrowing?.borrowDate || snapshot.createdAt);
  const dueDate = formatDate(borrowing?.dueDate);

  const documentHtml = `<!doctype html>
  <html lang="vi">
    <head>
      <meta charset="utf-8" />
      <title>Phiếu mượn ${escapeHtml(borrowingCode)}</title>
      <style>
        @page { size: A4 portrait; margin: 14mm; }
        * { box-sizing: border-box; }
        body { margin: 0; color: #172033; font-family: Arial, "Helvetica Neue", sans-serif; font-size: 12px; }
        .slip { max-width: 190mm; margin: 0 auto; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 12px; border-bottom: 2px solid #1f5f46; }
        .library-name { color: #1f5f46; font-size: 15px; font-weight: 700; text-transform: uppercase; }
        .title { margin: 8px 0 3px; font-size: 22px; }
        .code { color: #64748b; font-size: 11px; }
        .date-box { text-align: right; }
        .section { margin-top: 18px; }
        .section-title { margin: 0 0 8px; color: #1f5f46; font-size: 13px; text-transform: uppercase; }
        .info { width: 100%; border-collapse: collapse; }
        .info td { width: 50%; padding: 7px 10px; border: 1px solid #dce4df; vertical-align: top; }
        .label { display: block; margin-bottom: 3px; color: #64748b; font-size: 10px; }
        table.books { width: 100%; border-collapse: collapse; }
        table.books th, table.books td { border: 1px solid #dce4df; padding: 8px; text-align: left; }
        table.books th { background: #eef5f1; color: #315846; }
        table.books th:first-child, table.books td:first-child { width: 28px; text-align: center; }
        .note { min-height: 42px; padding: 8px; border: 1px solid #dce4df; }
        .signatures { display: flex; justify-content: space-between; margin-top: 28px; }
        .signature { width: 38%; text-align: center; }
        .signature strong { display: block; margin-bottom: 42px; }
        .signature span { display: block; border-top: 1px solid #aebbb4; padding-top: 5px; }
      </style>
    </head>
    <body>
      <main class="slip">
        <header class="header">
          <div><div class="library-name">Thư viện LibraHub</div><h1 class="title">PHIẾU MƯỢN SÁCH</h1><div class="code">Mã phiếu: ${escapeHtml(borrowingCode)}</div></div>
          <div class="date-box"><div>Ngày in: ${escapeHtml(new Date().toLocaleDateString('vi-VN'))}</div></div>
        </header>
        <section class="section">
          <h2 class="section-title">Thông tin độc giả</h2>
          <table class="info"><tbody>
            <tr><td><span class="label">Họ và tên</span><strong>${escapeHtml(memberName)}</strong></td><td><span class="label">Mã thành viên</span><strong>${escapeHtml(memberCode)}</strong></td></tr>
            <tr><td><span class="label">Liên hệ</span>${escapeHtml(memberContact)}</td><td><span class="label">Ngày mượn / Hạn trả</span>${escapeHtml(borrowDate)} — ${escapeHtml(dueDate)}</td></tr>
          </tbody></table>
        </section>
        <section class="section">
          <h2 class="section-title">Danh sách sách mượn (${details.length} bản sao)</h2>
          <table class="books"><thead><tr><th>STT</th><th>Tên sách</th><th>Mã bản sao</th><th>Vị trí</th></tr></thead><tbody>${rows}</tbody></table>
        </section>
        <section class="section"><h2 class="section-title">Ghi chú</h2><div class="note">${escapeHtml(snapshot.note || 'Không có ghi chú.')}</div></section>
        <div class="signatures">
          <div class="signature"><strong>Người mượn</strong><span>Ký và ghi rõ họ tên</span></div>
          <div class="signature"><strong>Thủ thư</strong><span>Ký và ghi rõ họ tên</span></div>
        </div>
      </main>
    </body>
  </html>`;

  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  };
  iframe.srcdoc = documentHtml;

  const cleanup = () => {
    window.removeEventListener('afterprint', cleanup);
    setTimeout(() => iframe.remove(), 100);
  };
  window.addEventListener('afterprint', cleanup);
}

export default function BorrowingCreateForm({ onCreated }) {
  const [memberSearch, setMemberSearch] = useState('');
  const [memberLookupTerm, setMemberLookupTerm] = useState('');
  const [selectedMember, setSelectedMember] = useState(null);
  const [bookSearch, setBookSearch] = useState('');
  const [bookLookupTerm, setBookLookupTerm] = useState('');
  const [selectedBook, setSelectedBook] = useState(null);
  const [selectedCopies, setSelectedCopies] = useState([]);
  const [note, setNote] = useState('');
  const [createdBorrowing, setCreatedBorrowing] = useState(null);
  const [printSnapshot, setPrintSnapshot] = useState(null);
  const [membershipWarning, setMembershipWarning] = useState('');
  const membersQuery = useStaffMembers(memberLookupTerm);
  const booksQuery = useStaffBookSearch(bookLookupTerm);
  const copiesQuery = useStaffBookCopies(selectedBook?.id);
  const create = useCreateStaffBorrowing();
  const members = membersQuery.data?.items ?? [];
  const books = booksQuery.data ?? [];
  const availableCopies = (copiesQuery.data ?? []).filter((copy) => copy.status === 'Available' && !['Damaged', 'Lost'].includes(copy.condition));
  const selectedBookCount = new Set(selectedCopies.map((copy) => copy.bookId)).size;
  const memberHasMembership = Boolean(selectedMember?.membershipId);

  function lookupMember(event) {
    event.preventDefault();
    const term = memberSearch.trim();
    if (term.length < 2) return;
    setSelectedMember(null);
    setSelectedCopies([]);
    setCreatedBorrowing(null);
    setPrintSnapshot(null);
    setMembershipWarning('');
    setSelectedBook(null);
    setBookSearch('');
    setBookLookupTerm('');
    setMemberLookupTerm(term);
  }

  function lookupBook(event) {
    event.preventDefault();
    const term = bookSearch.trim();
    if (term.length < 2 || !selectedMember) return;
    setSelectedBook(null);
    setBookLookupTerm(term);
  }

  function addCopy(copy) {
    if (!selectedBook || copy.bookId !== selectedBook.id || copy.status !== 'Available' || ['Damaged', 'Lost'].includes(copy.condition)) return;
    setSelectedCopies((current) => current.some((item) => item.id === copy.id) ? current : [...current, copy]);
  }

  function removeCopy(copyId) {
    setSelectedCopies((current) => current.filter((copy) => copy.id !== copyId));
  }

  async function confirmCreate() {
    if (create.isPending || !selectedMember || selectedCopies.length === 0) return;
    if (!memberHasMembership) {
      setMembershipWarning('Độc giả chưa được gán hạng thẻ. Vui lòng gán hạng thẻ trước khi lập phiếu mượn.');
      return;
    }
    setMembershipWarning('');
    try {
      const borrowing = await create.mutateAsync({
        userId: selectedMember.id,
        bookCopyIds: selectedCopies.map((copy) => copy.id),
        note: note.trim() || null,
      });
      const snapshot = {
        borrowing,
        member: selectedMember,
        copies: [...selectedCopies],
        note: note.trim(),
        createdAt: borrowing.borrowDate || new Date().toISOString(),
      };
      setCreatedBorrowing(borrowing);
      setPrintSnapshot(snapshot);
      onCreated(borrowing);
      setMemberSearch('');
      setMemberLookupTerm('');
      setSelectedMember(null);
      setBookSearch('');
      setBookLookupTerm('');
      setSelectedBook(null);
      setSelectedCopies([]);
      setNote('');
    } catch {
      // Keep the member and copies so staff can correct the issue or retry.
    }
  }

  return <section className={styles.checkoutCard} aria-labelledby="create-borrowing-heading">
    <header className={styles.checkoutHeading}>
      <div><p className={styles.checkoutEyebrow}>THỦ THƯ / LẬP PHIẾU MƯỢN</p><h2 id="create-borrowing-heading">Lập phiếu mượn</h2><p>Tra cứu độc giả, chọn sách và xác nhận giao sách.</p></div>
      <time dateTime={new Date().toISOString()}>{new Date().toLocaleDateString('vi-VN')}</time>
    </header>

    {create.isSuccess && createdBorrowing && <div className={styles.successBanner} role="status">Đã lập phiếu thành công. Hạn trả: {formatDate(createdBorrowing.dueDate)}.</div>}
    {create.error && <div className={styles.errorBanner}><ApiError error={create.error} /></div>}

    <div className={styles.checkoutGrid}>
      <div className={styles.checkoutWorkflow}>
        <section className={styles.checkoutSection} aria-labelledby="member-lookup-heading">
          <h3 id="member-lookup-heading"><span>1.</span> Tra cứu độc giả</h3>
          <form className={styles.lookupForm} onSubmit={lookupMember}>
            <label className={styles.checkoutField} htmlFor="member-search">Mã thành viên, email hoặc số điện thoại
              <input id="member-search" type="search" value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="Nhập thông tin độc giả" autoComplete="off" />
            </label>
            <button type="submit" className={styles.lookupButton} disabled={memberSearch.trim().length < 2 || membersQuery.isFetching}>Tra cứu</button>
          </form>
          <p className={styles.fieldHint}>Nhập tối thiểu 2 ký tự hoặc quét thẻ thành viên rồi nhấn Enter.</p>
          {membersQuery.isFetching && <p className={styles.queryStatus} role="status">Đang tra cứu độc giả…</p>}
          {membersQuery.error && <div className={styles.errorInline}><ApiError error={membersQuery.error} onRetry={() => membersQuery.refetch()} /></div>}
          {memberLookupTerm && !membersQuery.isFetching && !membersQuery.error && members.length === 0 && <p className={styles.emptyInline}>Không tìm thấy độc giả phù hợp.</p>}
          {members.length > 0 && <div className={styles.memberResults}>
            {members.map((member) => <article className={`${styles.memberCard} ${selectedMember?.id === member.id ? styles.memberSelected : ''}`} key={member.id}>
              <div className={styles.memberAvatar} aria-hidden="true">{member.fullName?.trim().charAt(0)?.toLocaleUpperCase() || '?'}</div>
              <div className={styles.memberDetails}><strong>{member.fullName} · {member.userCode}</strong><span>{member.email}{member.phoneNumber ? ` · ${member.phoneNumber}` : ''}</span><small>{member.membershipId ? 'Đã gán hạng thẻ' : 'Chưa gán hạng thẻ'} · {isActive(member.status) ? 'Tài khoản hoạt động' : `Tài khoản ${typeof member.status === 'number' ? ['đang hoạt động', 'không hoạt động', 'bị khóa', 'hết hạn'][member.status] ?? 'không khả dụng' : member.status}`}</small></div>
              <button type="button" className={styles.memberSelect} disabled={!isActive(member.status)} onClick={() => { setSelectedMember(member); setSelectedCopies([]); setCreatedBorrowing(null); setPrintSnapshot(null); setMembershipWarning(member.membershipId ? '' : 'Độc giả chưa được gán hạng thẻ. Vui lòng gán hạng thẻ trước khi lập phiếu mượn.'); }}>{selectedMember?.id === member.id ? 'Đã chọn' : 'Chọn'}</button>
            </article>)}
          </div>}
          {selectedMember && <div className={styles.selectedMemberNotice}>Độc giả đang lập phiếu: <strong>{selectedMember.fullName}</strong> · {selectedMember.userCode}<button type="button" onClick={() => { setSelectedMember(null); setSelectedCopies([]); }}>Đổi độc giả</button></div>}
        </section>

        <section className={styles.checkoutSection} aria-labelledby="book-search-heading">
          <h3 id="book-search-heading"><span>2.</span> Tìm và thêm sách vào phiếu</h3>
          <form className={styles.scanForm} onSubmit={lookupBook}>
            <label className={styles.checkoutField} htmlFor="book-search">Tên sách hoặc ISBN
              <input id="book-search" type="search" value={bookSearch} onChange={(event) => setBookSearch(event.target.value)} placeholder={selectedMember ? 'Nhập tên sách hoặc ISBN…' : 'Tra cứu và chọn độc giả trước'} autoComplete="off" disabled={!selectedMember} />
            </label>
            <button type="submit" className={styles.scanButton} aria-label="Tìm sách" disabled={!selectedMember || bookSearch.trim().length < 2 || booksQuery.isFetching}>Tìm</button>
          </form>
          <p className={styles.fieldHint}>Chọn đầu sách để xem các bản sao còn sẵn. Phiếu mượn sẽ ghi nhận từng bản sao cụ thể.</p>
          {booksQuery.isFetching && <p className={styles.queryStatus} role="status">Đang tìm sách…</p>}
          {booksQuery.error && <div className={styles.errorInline}><ApiError error={booksQuery.error} onRetry={() => booksQuery.refetch()} /></div>}
          {bookLookupTerm && !booksQuery.isFetching && !booksQuery.error && books.length === 0 && <p className={styles.emptyInline}>Không tìm thấy sách phù hợp.</p>}
          {bookLookupTerm && books.length > 0 && <div className={styles.bookResults} aria-label="Kết quả tìm sách">
            {books.map((book) => <button type="button" key={book.id} disabled={book.status !== 'Active'} className={selectedBook?.id === book.id ? styles.bookSelected : styles.bookOption} onClick={() => { setSelectedBook(book); setBookSearch(''); setBookLookupTerm(''); }}>
              <strong>{book.title}</strong><span>ISBN {book.isbn || '—'} · {book.status === 'Active' ? `${book.availableCopies ?? 0} bản còn sẵn` : 'Sách không lưu hành'}</span>
            </button>)}
          </div>}
          {selectedBook && <div className={styles.copyResults}>
            <div className={styles.copyHeading}><strong>{selectedBook.title}</strong><span>{copiesQuery.isPending ? 'Đang tải bản sao…' : `${availableCopies.length} bản còn sẵn`}</span></div>
            {copiesQuery.error && <div className={styles.errorInline}><ApiError error={copiesQuery.error} onRetry={() => copiesQuery.refetch()} /></div>}
            {!copiesQuery.isPending && !copiesQuery.error && availableCopies.length === 0 && <p className={styles.emptyInline}>Đầu sách hiện không có bản sao khả dụng để mượn.</p>}
            {availableCopies.map((copy) => {
              const isAdded = selectedCopies.some((selected) => selected.id === copy.id);
              return <article className={styles.copyResult} key={copy.id}>
                <div><strong>{copy.copyCode || 'Chưa có mã bản sao'}</strong><span>{copy.locationCode || 'Chưa gán vị trí'} · {copy.condition || 'Chưa rõ tình trạng'}</span></div>
                <span className={styles.availableBadge}>Còn sẵn</span>
                <button type="button" className={styles.copyAdd} disabled={isAdded} onClick={() => addCopy(copy)}>{isAdded ? 'Đã thêm' : 'Thêm vào phiếu'}</button>
              </article>;
            })}
            <button type="button" className={styles.addAnotherBook} onClick={() => { setSelectedBook(null); setBookSearch(''); setBookLookupTerm(''); }}>Chọn thêm đầu sách</button>
          </div>}
          <div className={styles.selectedCopyList}>
            <h4>Đã thêm {selectedBookCount} đầu sách · {selectedCopies.length} bản sao</h4>
            {selectedCopies.length === 0 ? <p className={styles.emptyInline}>Chưa có bản sao nào được thêm.</p> : selectedCopies.map((copy) => <article className={styles.selectedCopy} key={copy.id}>
              <div><strong>{copy.bookTitle || 'Không có tên sách'}</strong><span>{copy.copyCode || 'Chưa có mã'} · {copy.locationCode || 'Chưa gán vị trí'}</span></div>
              <button type="button" onClick={() => removeCopy(copy.id)} aria-label={`Xóa ${copy.copyCode || 'bản sao'} khỏi phiếu`}>Xóa</button>
            </article>)}
          </div>
        </section>
      </div>

      <aside className={styles.checkoutSummary} aria-labelledby="borrowing-summary-heading">
        <h3 id="borrowing-summary-heading">Tóm tắt phiếu mượn</h3>
        <span className={styles.draftBadge}>Phiếu mới</span>
        <dl className={styles.summaryDetails}>
          <div><dt>Độc giả</dt><dd>{selectedMember ? `${selectedMember.fullName} · ${selectedMember.userCode}` : 'Chưa chọn độc giả'}</dd></div>
          <div><dt>Ngày mượn</dt><dd>{new Date().toLocaleDateString('vi-VN')}</dd></div>
          <div><dt>Hạn trả</dt><dd>{createdBorrowing ? formatDate(createdBorrowing.dueDate) : 'Hệ Thống xác định theo policy'}</dd></div>
          <div><dt>Đầu sách trong phiếu</dt><dd><strong>{selectedBookCount}</strong></dd></div>
          <div><dt>Tổng số bản sao</dt><dd><strong>{selectedCopies.length}</strong></dd></div>
        </dl>
        <label className={styles.checkoutField} htmlFor="borrowing-note">Ghi chú
          <textarea id="borrowing-note" rows={4} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ghi chú tình trạng sách hoặc bàn giao" />
        </label>
        <span className={styles.noteCount}>{note.length} / 500 ký tự</span>
        {membershipWarning && <div className={styles.membershipWarning} role="alert">{membershipWarning}</div>}
        <button type="button" className={styles.confirmButton} disabled={!selectedMember || !memberHasMembership || selectedCopies.length === 0 || create.isPending} onClick={confirmCreate}>{create.isPending ? 'Đang xác nhận…' : 'Xác nhận mượn'}</button>
        {printSnapshot && <div className={styles.printSection}>
          <h4>In phiếu mượn</h4>
          <p>Bạn có muốn lưu phiếu này dưới dạng PDF không?</p>
          <button type="button" className={styles.printButton} onClick={() => printBorrowingSlip(printSnapshot)}>In phiếu mượn</button>
        </div>}
        <p className={styles.summaryFootnote}>Hạn trả và các điều kiện thành viên do Hệ thống kiểm tra theo chính sách hiện hành.</p>
      </aside>
    </div>
  </section>;
}
