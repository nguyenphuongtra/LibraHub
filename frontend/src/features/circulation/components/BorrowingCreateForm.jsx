import { useState } from 'react';
import ApiError from '../../../components/feedback/ApiError';
import { useCreateStaffBorrowing, useStaffBookCopies, useStaffBookSearch, useStaffMembers } from '../hooks/useStaffCirculation';
import styles from './BorrowingCreateForm.module.css';

const isActive = (status) => status === 0 || status === 'Active';
const formatDate = (value) => value ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('vi-VN') : 'Backend sẽ tính theo chính sách';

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
  const membersQuery = useStaffMembers(memberLookupTerm);
  const booksQuery = useStaffBookSearch(bookLookupTerm);
  const copiesQuery = useStaffBookCopies(selectedBook?.id);
  const create = useCreateStaffBorrowing();
  const members = membersQuery.data?.items ?? [];
  const books = booksQuery.data ?? [];
  const availableCopies = (copiesQuery.data ?? []).filter((copy) => copy.status === 'Available' && !['Damaged', 'Lost'].includes(copy.condition));
  const selectedBookCount = new Set(selectedCopies.map((copy) => copy.bookId)).size;

  function lookupMember(event) {
    event.preventDefault();
    const term = memberSearch.trim();
    if (term.length < 2) return;
    setSelectedMember(null);
    setSelectedCopies([]);
    setCreatedBorrowing(null);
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
    try {
      const borrowing = await create.mutateAsync({
        userId: selectedMember.id,
        bookCopyIds: selectedCopies.map((copy) => copy.id),
        note: note.trim() || null,
      });
      setCreatedBorrowing(borrowing);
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
              <button type="button" className={styles.memberSelect} disabled={!isActive(member.status)} onClick={() => { setSelectedMember(member); setSelectedCopies([]); setCreatedBorrowing(null); }}>{selectedMember?.id === member.id ? 'Đã chọn' : 'Chọn'}</button>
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
          <div><dt>Hạn trả</dt><dd>{createdBorrowing ? formatDate(createdBorrowing.dueDate) : 'Backend xác định theo policy'}</dd></div>
          <div><dt>Đầu sách trong phiếu</dt><dd><strong>{selectedBookCount}</strong></dd></div>
          <div><dt>Tổng số bản sao</dt><dd><strong>{selectedCopies.length}</strong></dd></div>
        </dl>
        <label className={styles.checkoutField} htmlFor="borrowing-note">Ghi chú
          <textarea id="borrowing-note" rows={4} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ghi chú tình trạng sách hoặc bàn giao" />
        </label>
        <span className={styles.noteCount}>{note.length} / 500 ký tự</span>
        <button type="button" className={styles.confirmButton} disabled={!selectedMember || selectedCopies.length === 0 || create.isPending} onClick={confirmCreate}>{create.isPending ? 'Đang xác nhận…' : 'Xác nhận mượn'}</button>
        <p className={styles.summaryFootnote}>Hạn trả và các điều kiện thành viên do backend kiểm tra theo chính sách hiện hành.</p>
      </aside>
    </div>
  </section>;
}
