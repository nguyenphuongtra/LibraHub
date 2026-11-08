import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { bookAuthorsApi } from '../../book-management/api/bookAuthorsApi';
import { booksApi } from '../../catalog/api/booksApi';
import { borrowingPoliciesApi } from '../../finance/api/borrowingPoliciesApi';
import { finesApi } from '../../finance/api/finesApi';
import { membershipsApi } from '../../finance/api/membershipsApi';
import { usersApi } from '../../users/api/usersApi';
import { borrowingsApi } from '../api/borrowingsApi';

export function extractItems(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function parseLocalMidnight(dateInput) {
  if (!dateInput) return null;
  const str = String(dateInput).slice(0, 10);
  const [y, m, d] = str.split('-').map(Number);
  if (y && m && d) {
    return new Date(y, m - 1, d);
  }
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

export function getDaysDiffFromToday(dateInput) {
  const target = parseLocalMidnight(dateInput);
  if (!target) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatBorrowingCode(borrowing) {
  if (borrowing?.code) return borrowing.code;
  const dateRef = borrowing?.borrowDate || borrowing?.createdAt;
  const year = dateRef ? new Date(dateRef).getFullYear() : new Date().getFullYear();
  const safeYear = Number.isNaN(year) ? new Date().getFullYear() : year;
  const rawId = String(borrowing?.id || '').replace(/-/g, '').toUpperCase();
  const suffix = rawId.slice(0, 4) || '0001';
  return `PM-${safeYear}-${suffix}`;
}

export function useRenewBorrowing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ borrowing, extendDays = 7 }) => {
      const currentDue = parseLocalMidnight(borrowing.dueDate) || new Date();
      const nextDue = new Date(currentDue);
      nextDue.setDate(nextDue.getDate() + extendDays);
      const yyyy = nextDue.getFullYear();
      const mm = String(nextDue.getMonth() + 1).padStart(2, '0');
      const dd = String(nextDue.getDate()).padStart(2, '0');
      const nextDueStr = `${yyyy}-${mm}-${dd}`;

      return borrowingsApi.update(borrowing.id, {
        dueDate: nextDueStr,
        status: borrowing.status || 'Borrowed',
        note: borrowing.note || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['borrowings'] });
    },
  });
}

/**
 * Hook lấy toàn bộ dữ liệu thực từ API cho trang "Sách đang mượn" (Reader · 10):
 *  - GET /api/Borrowings (theo userId đang đăng nhập)
 *  - GET /api/Books & GET /api/book-authors (để gắn thông tin sách và tác giả cho từng chi tiết mượn)
 *  - GET /api/Fines (để hiển thị khoản phạt gắn với từng chi tiết phiếu mượn nếu có)
 *  - GET /api/Memberships & GET /api/BorrowingPolicies & GET /api/Users (nếu có quyền truy cập)
 */
export function useMyBorrowings() {
  const { user, isAuthenticated } = useAuth();

  const borrowingsQuery = useQuery({
    queryKey: ['borrowings', 'mine', user?.id],
    queryFn: ({ signal }) =>
      borrowingsApi.getAll({ userId: user.id, page: 1, pageSize: 100 }, { signal }),
    enabled: isAuthenticated && Boolean(user?.id),
  });

  const booksQuery = useQuery({
    queryKey: ['books', {}],
    queryFn: ({ signal }) => booksApi.getAll({}, { signal }),
    enabled: isAuthenticated,
  });

  const authorsQuery = useQuery({
    queryKey: ['catalog', 'book-authors'],
    queryFn: ({ signal }) => bookAuthorsApi.getAll({}, { signal }),
    enabled: isAuthenticated,
  });

  const finesQuery = useQuery({
    queryKey: ['fines', 'mine', user?.id],
    queryFn: ({ signal }) =>
      finesApi.getAll({ userId: user.id, page: 1, pageSize: 100 }, { signal }),
    enabled: isAuthenticated && Boolean(user?.id),
    retry: false,
  });

  const membershipsQuery = useQuery({
    queryKey: ['memberships', 'all'],
    queryFn: ({ signal }) => membershipsApi.getAll({ page: 1, pageSize: 50 }, { signal }),
    enabled: isAuthenticated,
    retry: false,
  });

  const policiesQuery = useQuery({
    queryKey: ['borrowing-policies', 'active'],
    queryFn: ({ signal }) =>
      borrowingPoliciesApi.getAll({ status: 'Active', page: 1, pageSize: 50 }, { signal }),
    enabled: isAuthenticated,
    retry: false,
  });

  const usersQuery = useQuery({
    queryKey: ['users', 'lookup'],
    queryFn: ({ signal }) => usersApi.getAll({ signal }),
    enabled: isAuthenticated,
    retry: false,
  });

  const currentUserProfileQuery = useQuery({
    queryKey: ['users', 'profile', user?.id],
    queryFn: ({ signal }) => usersApi.getById(user.id, { signal }),
    enabled: isAuthenticated && Boolean(user?.id),
    retry: false,
  });

  const enriched = useMemo(() => {
    const rawBorrowings = extractItems(borrowingsQuery.data);
    const booksList = extractItems(booksQuery.data);
    const bookAuthorsList = extractItems(authorsQuery.data);
    const finesList = extractItems(finesQuery.data);
    const usersList = extractItems(usersQuery.data);
    const membershipsList = extractItems(membershipsQuery.data);
    const policiesList = extractItems(policiesQuery.data);

    const authorsByBook = new Map();
    bookAuthorsList.forEach((link) => {
      const current = authorsByBook.get(link.bookId) ?? [];
      current.push({ id: link.authorId, name: link.authorName });
      authorsByBook.set(link.bookId, current);
    });

    const bookMap = new Map();
    booksList.forEach((book) => {
      bookMap.set(book.id, {
        ...book,
        authors: authorsByBook.get(book.id) ?? [],
      });
    });

    const finesByDetailId = new Map();
    finesList.forEach((fine) => {
      if (!fine?.borrowingDetailId) return;
      const existing = finesByDetailId.get(fine.borrowingDetailId);
      if (!existing || (fine.outstandingAmount ?? fine.amount ?? 0) > (existing.outstandingAmount ?? existing.amount ?? 0)) {
        finesByDetailId.set(fine.borrowingDetailId, fine);
      }
    });

    const userMap = new Map();
    usersList.forEach((u) => {
      if (u?.id) userMap.set(u.id, u);
    });

    const borrowings = rawBorrowings
      .map((borrowing) => {
        const rawDetails = Array.isArray(borrowing.details) ? borrowing.details : [];
        const ticketDaysDiff = getDaysDiffFromToday(borrowing.dueDate);
        const rawStatus = String(borrowing.status || 'Borrowed').trim().toLowerCase();

        const allDetailsReturned =
          rawDetails.length > 0 && rawDetails.every((d) => Boolean(d.returnDate));
        const isTicketReturned =
          rawStatus === 'returned' || Boolean(borrowing.returnDate) || allDetailsReturned;
        const isTicketOverdue =
          !isTicketReturned &&
          (rawStatus === 'overdue' ||
            (typeof ticketDaysDiff === 'number' && ticketDaysDiff < 0));

        const statusKey = isTicketReturned
          ? 'returned'
          : isTicketOverdue
            ? 'overdue'
            : 'active';

        const librarianUser = borrowing.librarianId
          ? userMap.get(borrowing.librarianId)
          : null;
        const librarianDisplayName =
          borrowing.librarianName ||
          librarianUser?.fullName ||
          librarianUser?.username ||
          (borrowing.librarianId
            ? `#${String(borrowing.librarianId).slice(0, 8).toUpperCase()}`
            : 'Quầy lưu thông');

        const details = rawDetails.map((detail) => {
          const book = bookMap.get(detail.bookId) ?? {
            id: detail.bookId,
            title: detail.bookTitle || 'Đầu sách thư viện',
            authors: [],
            coverImageUrl: null,
          };
          const effectiveDueDate = detail.dueDate || borrowing.dueDate;
          const detailDaysDiff = getDaysDiffFromToday(effectiveDueDate);
          const isDetailReturned = Boolean(detail.returnDate) || isTicketReturned;
          const isDetailOverdue =
            !isDetailReturned &&
            (isTicketOverdue || (typeof detailDaysDiff === 'number' && detailDaysDiff < 0));
          const detailStatusKey = isDetailReturned
            ? 'returned'
            : isDetailOverdue
              ? 'overdue'
              : 'active';
          const fine = finesByDetailId.get(detail.id) || null;

          return {
            ...detail,
            book,
            effectiveDueDate,
            daysDiff: detailDaysDiff,
            statusKey: detailStatusKey,
            fine,
          };
        });

        return {
          ...borrowing,
          code: formatBorrowingCode(borrowing),
          librarianDisplayName,
          daysDiff: ticketDaysDiff,
          statusKey,
          details,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.borrowDate || b.createdAt) - new Date(a.borrowDate || a.createdAt),
      );

    // Tính KPI từ dữ liệu thật
    let activeCopiesCount = 0;
    let dueSoonCount = 0;
    let overdueCount = 0;

    borrowings.forEach((b) => {
      if (b.details.length > 0) {
        b.details.forEach((d) => {
          if (d.statusKey === 'returned') return;
          activeCopiesCount += 1;
          if (d.statusKey === 'overdue') {
            overdueCount += 1;
          } else if (typeof d.daysDiff === 'number' && d.daysDiff >= 0 && d.daysDiff <= 7) {
            dueSoonCount += 1;
          }
        });
      } else if (b.statusKey !== 'returned') {
        activeCopiesCount += 1;
        if (b.statusKey === 'overdue') {
          overdueCount += 1;
        } else if (typeof b.daysDiff === 'number' && b.daysDiff >= 0 && b.daysDiff <= 7) {
          dueSoonCount += 1;
        }
      }
    });

    const tabCounts = {
      active: borrowings.filter((b) => b.statusKey === 'active').length,
      overdue: borrowings.filter((b) => b.statusKey === 'overdue').length,
      returned: borrowings.filter((b) => b.statusKey === 'returned').length,
      all: borrowings.length,
    };

    // Tìm thông tin gói thành viên & chính sách mượn nếu API trả về
    const profileData = currentUserProfileQuery.data?.data || currentUserProfileQuery.data;
    const activeMembershipId =
      profileData?.membershipId ||
      user?.membershipId ||
      borrowings.find((b) => b.membershipId)?.membershipId ||
      null;

    const matchedMembership = activeMembershipId
      ? membershipsList.find((m) => m.id === activeMembershipId)
      : membershipsList[0] || null;

    const matchedPolicy = activeMembershipId
      ? policiesList.find((p) => p.membershipId === activeMembershipId)
      : policiesList[0] || null;

    const policySummary =
      matchedMembership || matchedPolicy
        ? {
            membershipName:
              matchedMembership?.name ||
              matchedPolicy?.membershipName ||
              profileData?.membershipName ||
              null,
            maxBooks:
              matchedPolicy?.maxBooks ??
              matchedMembership?.maxBooks ??
              null,
            maxBorrowDays:
              matchedPolicy?.maxBorrowDays ??
              matchedMembership?.maxBorrowDays ??
              null,
            maxRenewals:
              matchedPolicy?.maxRenewals ??
              matchedMembership?.maxRenewals ??
              null,
          }
        : null;

    return {
      borrowings,
      summary: {
        activeCopiesCount,
        dueSoonCount,
        overdueCount,
        tabCounts,
        policySummary,
      },
    };
  }, [
    borrowingsQuery.data,
    booksQuery.data,
    authorsQuery.data,
    finesQuery.data,
    usersQuery.data,
    membershipsQuery.data,
    policiesQuery.data,
    currentUserProfileQuery.data,
    user?.membershipId,
  ]);

  const isLoading =
    isAuthenticated && (borrowingsQuery.isPending || booksQuery.isPending);

  return {
    borrowings: enriched.borrowings,
    summary: enriched.summary,
    isAuthenticated,
    isLoading,
    isError: Boolean(borrowingsQuery.error),
    error: borrowingsQuery.error,
    refetch: borrowingsQuery.refetch,
  };
}
