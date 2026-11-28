import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { filesApi } from '../../features/files/api/filesApi';

// Ảnh do hệ thống lưu có dạng /api/files/<guid>. Endpoint này cần đăng nhập nên không dùng thẳng
// được trong <img>; ta tải qua axios (có token) rồi hiển thị bằng blob.
const INTERNAL_FILE = /^\/api\/files\/[0-9a-f-]{36}$/i;

const initialsOf = (name) =>
  (name || 'TV').trim().split(/\s+/).slice(-2).map((s) => s.charAt(0)).join('').toUpperCase();

function Image({ src, className, fallback }) {
  const [failed, setFailed] = useState(false);
  if (failed) return fallback;
  return <img className={className} src={src} alt="" onError={() => setFailed(true)} />;
}

export default function UserAvatar({ name, url, className }) {
  const internal = INTERNAL_FILE.test(url ?? '');
  const blob = useQuery({
    queryKey: ['avatar-blob', url],
    queryFn: async ({ signal }) => URL.createObjectURL((await filesApi.download(url.split('/').pop(), { signal })).blob),
    enabled: internal,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
  const src = internal ? blob.data : url;
  const fallback = <span className={className} aria-hidden="true">{initialsOf(name)}</span>;
  // key theo src: đổi ảnh thì thử tải lại.
  return src ? <Image key={src} src={src} className={className} fallback={fallback} /> : fallback;
}
