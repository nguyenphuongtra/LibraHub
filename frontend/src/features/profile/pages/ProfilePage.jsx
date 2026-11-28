import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import PageContainer from '../../../components/common/PageContainer';
import ApiError from '../../../components/feedback/ApiError';
import Toast from '../../../components/feedback/Toast';
import UserAvatar from '../../../components/common/UserAvatar';
import { getApiError } from '../../../utils/getApiError';
import { useAuth } from '../../../hooks/useAuth';
import { authSession } from '../../../lib/authSession';
import { queryClient } from '../../../lib/queryClient';
import { usersApi } from '../../users/api/usersApi';
import styles from './ProfilePage.module.css';

const GENDERS = [
  { value: 0, label: 'Không khai báo' },
  { value: 1, label: 'Nam' },
  { value: 2, label: 'Nữ' },
];
const ROLE_LABEL = { Admin: 'Quản trị viên', Librarian: 'Thủ thư', Member: 'Độc giả' };
const STATUS_LABEL = { 0: 'Đang hoạt động', 1: 'Ngưng hoạt động', 2: 'Bị khóa', 3: 'Hết hạn', Active: 'Đang hoạt động', Inactive: 'Ngưng hoạt động', Locked: 'Bị khóa', Expired: 'Hết hạn' };
const today = () => new Date().toISOString().slice(0, 10);

const profileSchema = z.object({
  fullName: z.string().trim().min(1, 'Vui lòng nhập họ và tên.').max(100, 'Tối đa 100 ký tự.'),
  email: z.string().trim().min(1, 'Vui lòng nhập email.').email('Email không hợp lệ.').max(100, 'Tối đa 100 ký tự.'),
  phoneNumber: z.string().trim().max(20, 'Tối đa 20 ký tự.')
    .refine((v) => !v || /^[0-9+\-\s().]{8,20}$/.test(v), 'Số điện thoại không hợp lệ.'),
  dateOfBirth: z.string().refine((v) => !v || v <= today(), 'Ngày sinh không được ở tương lai.'),
  gender: z.coerce.number().int().min(0).max(2),
  address: z.string().trim().max(255, 'Tối đa 255 ký tự.'),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại.'),
  newPassword: z.string().min(8, 'Mật khẩu mới tối thiểu 8 ký tự.').max(100, 'Tối đa 100 ký tự.'),
  confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu mới.'),
}).refine((v) => v.newPassword === v.confirmPassword, { path: ['confirmPassword'], message: 'Mật khẩu nhập lại không khớp.' })
  .refine((v) => v.newPassword !== v.currentPassword, { path: ['newPassword'], message: 'Mật khẩu mới phải khác mật khẩu hiện tại.' });

const toFormValues = (u) => ({
  fullName: u?.fullName ?? '',
  email: u?.email ?? '',
  phoneNumber: u?.phoneNumber ?? '',
  dateOfBirth: u?.dateOfBirth ? String(u.dateOfBirth).slice(0, 10) : '',
  gender: u?.gender === 'Male' ? 1 : u?.gender === 'Female' ? 2 : Number(u?.gender ?? 0),
  address: u?.address ?? '',
});
const formatDate = (v) => (v ? new Date(v).toLocaleDateString('vi-VN') : '—');
const MAX_AVATAR = 2 * 1024 * 1024;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const STATUS_TONE = { 0: 'ok', Active: 'ok', 2: 'bad', Locked: 'bad' };

function Field({ label, error, hint, children }) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      {children}
      {error ? <span className={styles.error} aria-live="polite">{error}</span> : hint && <span className={styles.hint}>{hint}</span>}
    </label>
  );
}

function PasswordField({ label, error, hint, registration, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} error={error} hint={hint}>
      <span className={styles.passwordWrap}>
        <input className={styles.input} type={show ? 'text' : 'password'} autoComplete={autoComplete} {...registration} />
        <button type="button" className={styles.reveal} onClick={() => setShow((v) => !v)} aria-pressed={show}>
          {show ? 'Ẩn' : 'Hiện'}
        </button>
      </span>
    </Field>
  );
}

function strength(value) {
  const checks = [value.length >= 8, /[a-z]/.test(value) && /[A-Z]/.test(value), /\d/.test(value), /[^A-Za-z0-9]/.test(value)];
  const score = value ? checks.filter(Boolean).length : 0;
  return { score, label: ['', 'Yếu', 'Trung bình', 'Khá', 'Mạnh'][score] };
}

function AvatarSection({ account, notify }) {
  const inputRef = useRef(null);
  const profileKey = ['profile', account.id];
  const upload = useMutation({
    mutationFn: (file) => usersApi.uploadAvatar(account.id, file),
    onSuccess: (user) => { queryClient.setQueryData(profileKey, user); notify('success', 'Đã cập nhật ảnh đại diện.'); },
    onError: (error) => notify('error', getApiError(error).message),
  });
  const remove = useMutation({
    mutationFn: () => usersApi.update(account.id, {
      email: account.email, fullName: account.fullName, phoneNumber: account.phoneNumber ?? null,
      dateOfBirth: account.dateOfBirth ? String(account.dateOfBirth).slice(0, 10) : null,
      gender: toFormValues(account).gender, address: account.address ?? null, avatarUrl: null,
    }),
    onSuccess: (user) => { queryClient.setQueryData(profileKey, user); notify('success', 'Đã xóa ảnh đại diện.'); },
    onError: (error) => notify('error', getApiError(error).message),
  });
  const busy = upload.isPending || remove.isPending;

  function choose(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) return notify('error', 'Chỉ chấp nhận ảnh JPG, PNG hoặc WebP.');
    if (file.size > MAX_AVATAR) return notify('error', 'Ảnh quá lớn. Vui lòng chọn ảnh tối đa 2 MB.');
    upload.mutate(file);
  }

  return (
    <div className={styles.section}>
      <h2 className={styles.sectionTitle}>Ảnh đại diện</h2>
      <div className={styles.avatarRow}>
        <UserAvatar name={account.fullName} url={account.avatarUrl} className={styles.avatarSm} />
        <div className={styles.avatarActions}>
          <div className={styles.avatarButtons}>
            <button type="button" className={styles.secondary} disabled={busy} onClick={() => inputRef.current?.click()}>
              {upload.isPending ? 'Đang tải lên…' : account.avatarUrl ? 'Đổi ảnh' : 'Tải ảnh lên'}
            </button>
            {account.avatarUrl && (
              <button type="button" className={styles.danger} disabled={busy} onClick={() => remove.mutate()}>
                {remove.isPending ? 'Đang xóa…' : 'Xóa ảnh'}
              </button>
            )}
          </div>
          <p className={styles.hint}>JPG, PNG hoặc WebP, tối đa 2 MB. Ảnh được lưu ngay khi tải lên.</p>
        </div>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={choose} />
      </div>
    </div>
  );
}

function InfoForm({ account, notify }) {
  const { session } = useAuth();
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: toFormValues(account),
  });
  const save = useMutation({
    mutationFn: (values) => usersApi.update(account.id, {
      email: values.email.trim(),
      fullName: values.fullName.trim(),
      phoneNumber: values.phoneNumber.trim() || null,
      dateOfBirth: values.dateOfBirth || null,
      gender: values.gender,
      avatarUrl: account.avatarUrl ?? null,
      address: values.address.trim() || null,
    }),
    onSuccess: (user) => {
      // Cập nhật tên/email trong phiên để Header hiển thị ngay (đổi phiên sẽ xóa cache nên set trước).
      authSession.set({ ...session, fullName: user.fullName, email: user.email });
      queryClient.setQueryData(['profile', account.id], user);
      reset(toFormValues(user));
      notify('success', 'Cập nhật hồ sơ thành công.');
    },
    onError: (error) => notify('error', getApiError(error).message),
  });

  return (
    <form className={styles.form} noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Thông tin cơ bản</h2>
        <p className={styles.sectionHint}>Tên và email hiển thị trên thẻ thư viện và các thông báo gửi tới bạn.</p>
        <div className={styles.grid}>
          <Field label="Họ và tên *" error={errors.fullName?.message}>
            <input className={styles.input} autoComplete="name" {...register('fullName')} />
          </Field>
          <Field label="Email *" error={errors.email?.message}>
            <input className={styles.input} type="email" autoComplete="email" {...register('email')} />
          </Field>
          <Field label="Ngày sinh" error={errors.dateOfBirth?.message}>
            <input className={styles.input} type="date" max={today()} {...register('dateOfBirth')} />
          </Field>
          <Field label="Giới tính" error={errors.gender?.message}>
            <select className={styles.input} {...register('gender')}>
              {GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </Field>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Liên hệ</h2>
        <div className={styles.grid}>
          <Field label="Số điện thoại" error={errors.phoneNumber?.message}>
            <input className={styles.input} type="tel" autoComplete="tel" placeholder="0901 234 567" {...register('phoneNumber')} />
          </Field>
          <Field label="Địa chỉ" error={errors.address?.message}>
            <input className={styles.input} autoComplete="street-address" placeholder="Số nhà, đường, quận / huyện, tỉnh / thành" {...register('address')} />
          </Field>
        </div>
      </div>

      <AvatarSection account={account} notify={notify} />

      <ApiError error={save.error} />
      <div className={styles.actionBar}>
        <span className={styles.status} aria-live="polite">
          {isDirty ? 'Có thay đổi chưa lưu.' : ''}
        </span>
        <button type="button" className={styles.secondary} disabled={!isDirty || save.isPending}
          onClick={() => { reset(toFormValues(account)); save.reset(); }}>Hoàn tác</button>
        <button type="submit" className={styles.primary} disabled={!isDirty || save.isPending}>
          {save.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
        </button>
      </div>
    </form>
  );
}

function PasswordForm({ userId, notify }) {
  const { register, handleSubmit, reset, control, formState: { errors } } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const change = useMutation({
    mutationFn: (v) => usersApi.changePassword(userId, { currentPassword: v.currentPassword, newPassword: v.newPassword }),
    onSuccess: () => { reset(); notify('success', 'Đổi mật khẩu thành công.'); },
    onError: (error) => notify('error', getApiError(error).message),
  });
  const next = useWatch({ control, name: 'newPassword' }) ?? '';
  const { score, label } = strength(next);
  return (
    <form className={styles.form} noValidate onSubmit={handleSubmit((v) => change.mutate(v))}>
      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Đổi mật khẩu</h2>
        <p className={styles.sectionHint}>Dùng mật khẩu dài, khó đoán và không trùng với tài khoản khác.</p>
        <div className={styles.stack}>
          <PasswordField label="Mật khẩu hiện tại" autoComplete="current-password" error={errors.currentPassword?.message} registration={register('currentPassword')} />
          <PasswordField label="Mật khẩu mới" autoComplete="new-password" error={errors.newPassword?.message} registration={register('newPassword')} />
          <div className={styles.meter} aria-hidden={!next}>
            <div className={styles.meterBars}>
              {[1, 2, 3, 4].map((n) => <span key={n} className={n <= score ? `${styles.bar} ${styles[`level${score}`]}` : styles.bar} />)}
            </div>
            <span className={styles.meterLabel}>{next ? `Độ mạnh: ${label}` : 'Tối thiểu 8 ký tự; thêm chữ hoa, số, ký tự đặc biệt để mạnh hơn.'}</span>
          </div>
          <PasswordField label="Nhập lại mật khẩu mới" autoComplete="new-password" error={errors.confirmPassword?.message} registration={register('confirmPassword')} />
        </div>
      </div>
      <ApiError error={change.error} />
      <div className={styles.actionBar}>
        <span className={styles.status} />
        <button type="submit" className={styles.primary} disabled={change.isPending}>
          {change.isPending ? 'Đang cập nhật…' : 'Cập nhật mật khẩu'}
        </button>
      </div>
    </form>
  );
}

const TABS = [{ id: 'info', label: 'Thông tin cá nhân' }, { id: 'security', label: 'Bảo mật' }];
const QUICK_LINKS = [
  { to: '/borrowings', label: 'Sách đang mượn' },
  { to: '/reservations', label: 'Sách đặt trước' },
  { to: '/fines', label: 'Tiền phạt' },
  { to: '/notifications', label: 'Thông báo' },
];

export default function ProfilePage() {
  const { user, isAuthenticated } = useAuth();
  const [tab, setTab] = useState('info');
  const [toast, setToast] = useState(null);
  const notify = useCallback((type, message) => setToast({ id: Date.now(), type, message }), []);
  const closeToast = useCallback(() => setToast(null), []);
  useEffect(() => { document.title = 'Hồ sơ cá nhân · Thư viện thành phố'; }, []);
  const query = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: ({ signal }) => usersApi.getById(user.id, { signal }),
    enabled: isAuthenticated && Boolean(user?.id),
  });
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const account = query.data;

  return (
    <PageContainer className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link><span aria-hidden="true">/</span>
        <span aria-current="page">Hồ sơ cá nhân</span>
      </nav>
      {query.isPending && <p className={styles.muted} aria-busy="true">Đang tải hồ sơ…</p>}
      {query.error && <ApiError error={query.error} onRetry={() => query.refetch()} />}
      {account && (
        <>
          <section className={styles.hero} aria-label="Tổng quan tài khoản">
            <div className={styles.banner} aria-hidden="true" />
            <div className={styles.heroBody}>
              <UserAvatar name={account.fullName} url={account.avatarUrl} className={styles.avatar} />
              <div className={styles.heroText}>
                <h1 className={styles.name}>{account.fullName}</h1>
                <p className={styles.email}>{account.email}</p>
                <div className={styles.badges}>
                  <span className={`${styles.badge} ${styles.role}`}>{ROLE_LABEL[account.roleName] ?? account.roleName}</span>
                  <span className={`${styles.badge} ${styles[STATUS_TONE[account.status] ?? 'muted']}`}>{STATUS_LABEL[account.status] ?? '—'}</span>
                  <span className={styles.code}>Mã {account.userCode}</span>
                </div>
              </div>
            </div>
          </section>

          <div className={styles.layout}>
            <section className={styles.panel}>
              <div className={styles.tabs} role="tablist" aria-label="Nội dung hồ sơ">
                {TABS.map((t) => (
                  <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id}
                    aria-controls={`panel-${t.id}`} className={tab === t.id ? `${styles.tab} ${styles.tabActive}` : styles.tab}
                    onClick={() => setTab(t.id)}>{t.label}</button>
                ))}
              </div>
              <div id="panel-info" role="tabpanel" aria-labelledby="tab-info" hidden={tab !== 'info'}>
                <InfoForm key={account.id} account={account} notify={notify} />
              </div>
              <div id="panel-security" role="tabpanel" aria-labelledby="tab-security" hidden={tab !== 'security'}>
                <PasswordForm userId={account.id} notify={notify} />
              </div>
            </section>

            <aside className={styles.side} aria-label="Thông tin tài khoản">
              <div className={styles.card}>
                <h2 className={styles.cardTitle}>Tài khoản</h2>
                <dl className={styles.facts}>
                  <div><dt>Mã người dùng</dt><dd>{account.userCode}</dd></div>
                  <div><dt>Vai trò</dt><dd>{ROLE_LABEL[account.roleName] ?? account.roleName ?? '—'}</dd></div>
                  <div><dt>Ngày tham gia</dt><dd>{formatDate(account.createdAt)}</dd></div>
                  <div><dt>Cập nhật gần nhất</dt><dd>{formatDate(account.updatedAt)}</dd></div>
                </dl>
              </div>
              <div className={styles.card}>
                <h2 className={styles.cardTitle}>Truy cập nhanh</h2>
                <div className={styles.links}>
                  {QUICK_LINKS.map((l) => (
                    <Link key={l.to} to={l.to} className={styles.link}>{l.label}<span aria-hidden="true">→</span></Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </>
      )}
      <Toast toast={toast} onClose={closeToast} />
    </PageContainer>
  );
}
