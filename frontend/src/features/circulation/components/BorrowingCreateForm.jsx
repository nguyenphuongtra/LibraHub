import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ApiError from '../../../components/feedback/ApiError';
import { useCreateStaffBorrowing, useStaffBookCopies, useStaffBookSearch, useStaffLocations, useStaffMembers } from '../hooks/useStaffCirculation';
import { reservationsApi } from '../../reservations/api/reservationsApi';
import styles from './BorrowingCreateForm.module.css';

const PAGE_SIZE = 50;
const isActive = (status) => status === 0 || status === 'Active';

async function fetchPages(fetchPage, signal) {
  const first = await fetchPage(1, signal);
  const pages = [first];
  for (let page = 2; page <= (first.totalPages ?? 1); page += 1) {
    pages.push(await fetchPage(page, signal));
  }
  return pages.flatMap((result) => result.items ?? []);
}

export default function BorrowingCreateForm({ onCreated }) {
  const [step, setStep] = useState(1);
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMember, setSelectedMember] = useState(null);
  const [bookSearch, setBookSearch] = useState('');
  const [selectedBook, setSelectedBook] = useState(null);
  const [selectedCopies, setSelectedCopies] = useState({});
  const [note, setNote] = useState('');
  const membersQuery = useStaffMembers();
  const booksQuery = useStaffBookSearch(bookSearch);
  const copiesQuery = useStaffBookCopies(selectedBook?.id);
  const readyReservationsQuery = useQuery({
    queryKey: ['staff-circulation', 'ready-reservations', selectedMember?.id, selectedBook?.id],
    queryFn: ({ signal }) => fetchPages(
      (page, pageSignal) => reservationsApi.getAll({
        userId: selectedMember.id,
        bookId: selectedBook.id,
        page,
        pageSize: PAGE_SIZE,
      }, { signal: pageSignal }),
      signal,
    ),
    enabled: Boolean(selectedMember?.id && selectedBook?.id),
  });
  const locationsQuery = useStaffLocations();
  const create = useCreateStaffBorrowing();

  const members = useMemo(() => {
    const term = memberSearch.trim().toLowerCase();
    return (membersQuery.data ?? []).filter((member) => !term || [member.userCode, member.fullName, member.email].some((value) => String(value ?? '').toLowerCase().includes(term)));
  }, [membersQuery.data, memberSearch]);
  const locations = useMemo(() => new Map((locationsQuery.data ?? []).map((location) => [location.id, location.code])), [locationsQuery.data]);
  const readyReservationByCopyId = useMemo(() => new Map(
    (readyReservationsQuery.data ?? [])
      .filter((reservation) => reservation.status === 'ReadyForPickup' && reservation.bookCopyId)
      .map((reservation) => [reservation.bookCopyId, reservation]),
  ), [readyReservationsQuery.data]);
  const availableCopies = (copiesQuery.data ?? []).filter((copy) =>
    (copy.status === 'Available' && !['Damaged', 'Lost'].includes(copy.condition)) ||
    (copy.status === 'Reserved' && readyReservationByCopyId.has(copy.id)),
  );
  const copySelections = Object.values(selectedCopies);

  function selectMember(member) {
    setSelectedMember(member);
    setSelectedBook(null);
    setBookSearch('');
    setSelectedCopies({});
    setStep(2);
  }

  function toggleCopy(copy) {
    setSelectedCopies((current) => {
      if (current[copy.id]) {
        const next = { ...current };
        delete next[copy.id];
        return next;
      }
      return { ...current, [copy.id]: {
        id: copy.id,
        bookId: copy.bookId,
        title: selectedBook.title,
        copyCode: copy.copyCode,
        locationId: copy.locationId,
        locationCode: locations.get(copy.locationId),
      } };
    });
  }

  async function confirmCreate() {
    if (create.isPending || !selectedMember || copySelections.length === 0) return;
    try {
      const borrowing = await create.mutateAsync({
        userId: selectedMember.id,
        bookCopyIds: copySelections.map((copy) => copy.id),
        note: note.trim() || null,
      });
      onCreated(borrowing);
      setStep(1);
      setMemberSearch('');
      setSelectedMember(null);
      setBookSearch('');
      setSelectedBook(null);
      setSelectedCopies({});
      setNote('');
    } catch {
      // Keep the confirmation step and show the backend's policy or inventory error.
    }
  }

  return <section className={styles.card} aria-labelledby="create-borrowing-heading">
    <div className={styles.heading}><div><p className={styles.eyebrow}>QUẦY THỦ THƯ</p><h2 id="create-borrowing-heading">Tạo phiếu mượn</h2></div><span className={styles.selectionCount}>{copySelections.length} bản sao đã chọn</span></div>
    <ol className={styles.steps} aria-label="Các bước lập phiếu">
      {[['01', 'Độc giả'], ['02', 'Sách'], ['03', 'Xác nhận']].map(([number, label], index) => <li key={number} className={step === index + 1 ? styles.stepActive : step > index + 1 ? styles.stepDone : ''} aria-current={step === index + 1 ? 'step' : undefined}><span>{number}</span>{label}</li>)}
    </ol>

    {step === 1 && <div className={styles.stepBody}>
      <label className={styles.field} htmlFor="member-search">Tìm độc giả theo mã, tên hoặc email
        <input id="member-search" type="search" value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="Ví dụ: mã thành viên, tên hoặc email" autoComplete="off" />
      </label>
      {membersQuery.error && <ApiError error={membersQuery.error} onRetry={() => membersQuery.refetch()} />}
      {membersQuery.isPending && <div className={styles.loading} role="status">Đang tải danh sách thành viên…</div>}
      {!membersQuery.isPending && !membersQuery.error && members.length === 0 && <p className={styles.empty}>Không tìm thấy thành viên phù hợp.</p>}
      {!membersQuery.isPending && !membersQuery.error && members.length > 0 && <div className={styles.memberResults}>
        {members.slice(0, 20).map((member) => <article className={styles.memberRow} key={member.id}>
          <div className={styles.memberInfo}><strong>{member.fullName}</strong><span>{member.userCode} · {member.email}</span><small>{isActive(member.status) ? 'Tài khoản đang hoạt động' : `Tài khoản không hoạt động (${typeof member.status === 'number' ? ['Active', 'Inactive', 'Locked', 'Expired'][member.status] ?? member.status : member.status})`} · {member.membershipId ? 'Đã có Membership' : 'Chưa được gán Membership'}</small></div>
          <button type="button" className={styles.selectButton} disabled={!isActive(member.status)} onClick={() => selectMember(member)}>{!isActive(member.status) ? 'Không khả dụng' : selectedMember?.id === member.id ? 'Đã chọn' : 'Chọn độc giả'}</button>
        </article>)}
      </div>}
      <p className={styles.policyNote}>Backend sẽ kiểm tra Membership đang hoạt động, policy, giới hạn mượn, sách quá hạn và các điều kiện nghiệp vụ khi xác nhận.</p>
    </div>}

    {step === 2 && <div className={styles.stepBody}>
      <div className={styles.selectedMember}><span>Độc giả đã chọn</span><strong>{selectedMember?.fullName}</strong><small>{selectedMember?.userCode} · {selectedMember?.email}</small><button type="button" onClick={() => setStep(1)}>Đổi độc giả</button></div>
      <label className={styles.field} htmlFor="book-search">Tìm sách theo tên hoặc ISBN
        <input id="book-search" type="search" value={bookSearch} onChange={(event) => { setBookSearch(event.target.value); setSelectedBook(null); setSelectedCopies({}); }} placeholder="Nhập ít nhất 2 ký tự" autoComplete="off" />
      </label>
      {booksQuery.isFetching && <div className={styles.loading} role="status">Đang tìm sách…</div>}
      {booksQuery.error && <ApiError error={booksQuery.error} onRetry={() => booksQuery.refetch()} />}
      {!booksQuery.isPending && bookSearch.trim().length >= 2 && !booksQuery.error && (booksQuery.data ?? []).length === 0 && <p className={styles.empty}>Không tìm thấy sách phù hợp.</p>}
      {(booksQuery.data ?? []).length > 0 && <div className={styles.bookResults} aria-label="Kết quả sách">
        {(booksQuery.data ?? []).slice(0, 20).map((book) => <button type="button" key={book.id} disabled={book.status !== 'Active'} className={selectedBook?.id === book.id ? styles.bookSelected : styles.bookOption} onClick={() => { if (selectedBook?.id !== book.id) setSelectedCopies({}); setSelectedBook(book); }}><strong>{book.title}</strong><span>ISBN {book.isbn} · {book.status === 'Active' ? 'Đang lưu hành' : `Không khả dụng (${book.status})`}</span></button>)}
      </div>}
      {selectedBook && <div className={styles.copySection}>
        <div className={styles.copyHeading}><strong>Bản sao · {selectedBook.title}</strong><span>{availableCopies.length} bản có thể lập phiếu</span></div>
        {(copiesQuery.isPending || readyReservationsQuery.isPending) && <div className={styles.loading} role="status">Đang tải tình trạng bản sao và lượt đặt trước…</div>}
        {readyReservationsQuery.error && <ApiError error={readyReservationsQuery.error} onRetry={() => readyReservationsQuery.refetch()} />}
        {copiesQuery.error && <ApiError error={copiesQuery.error} onRetry={() => copiesQuery.refetch()} />}
        {!copiesQuery.isPending && !readyReservationsQuery.isPending && !copiesQuery.error && !readyReservationsQuery.error && availableCopies.length === 0 && <p className={styles.empty}>Không có bản sao sẵn sàng hoặc được giữ cho độc giả này.</p>}
        {availableCopies.map((copy) => <label key={copy.id} className={styles.copyOption}>
          <input type="checkbox" checked={Boolean(selectedCopies[copy.id])} onChange={() => toggleCopy(copy)} />
          <span><strong>{copy.copyCode || 'Chưa có mã bản sao'}</strong><small>{copy.condition || 'Chưa có thông tin tình trạng'}</small></span>
          <small className={styles.location}>{readyReservationByCopyId.has(copy.id) ? `Đã giữ cho độc giả này · nhận trước ${readyReservationByCopyId.get(copy.id).pickupExpiresAt ? new Date(readyReservationByCopyId.get(copy.id).pickupExpiresAt).toLocaleString('vi-VN') : 'theo hàng đợi'}` : copy.locationId ? locations.get(copy.locationId) || 'Không có mã vị trí' : 'Chưa gán vị trí'}</small>
        </label>)}
      </div>}
      <div className={styles.stepActions}><button type="button" className={styles.secondaryButton} onClick={() => setStep(1)}>Quay lại</button><button type="button" className={styles.primaryButton} disabled={copySelections.length === 0 || copiesQuery.isPending || readyReservationsQuery.isPending || Boolean(readyReservationsQuery.error)} onClick={() => setStep(3)}>Tiếp tục · {copySelections.length} bản</button></div>
    </div>}

    {step === 3 && <div className={styles.stepBody}>
      <div className={styles.confirmMember}><span>Độc giả</span><strong>{selectedMember?.fullName}</strong><small>{selectedMember?.userCode} · {selectedMember?.email}</small></div>
      <div className={styles.confirmCopies}><div className={styles.copyHeading}><strong>Bản sao mượn</strong><span>{copySelections.length} bản</span></div>{copySelections.map((copy) => <div className={styles.confirmCopy} key={copy.id}><strong>{copy.title}</strong><span>{copy.copyCode || 'Chưa có mã'}{copy.locationCode || locations.get(copy.locationId) ? ` · ${copy.locationCode || locations.get(copy.locationId)}` : ''}</span></div>)}</div>
      <label className={styles.field} htmlFor="borrowing-note">Ghi chú <span className={styles.optional}>Không bắt buộc</span><textarea id="borrowing-note" rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ghi chú cho phiếu mượn" /></label>
      <p className={styles.policyNote}>Hạn trả sẽ do backend xác định theo policy của Membership. Hệ thống sẽ kiểm tra lại trạng thái bản sao và điều kiện mượn khi tạo phiếu.</p>
      {create.error && <ApiError error={create.error} />}
      <div className={styles.stepActions}><button type="button" className={styles.secondaryButton} disabled={create.isPending} onClick={() => setStep(2)}>Quay lại</button><button type="button" className={styles.primaryButton} disabled={create.isPending || !selectedMember || copySelections.length === 0} onClick={confirmCreate}>{create.isPending ? 'Đang tạo phiếu…' : 'Xác nhận tạo phiếu'}</button></div>
    </div>}
  </section>;
}
