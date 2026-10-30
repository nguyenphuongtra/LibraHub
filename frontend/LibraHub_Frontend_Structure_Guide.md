# LibraHub — Quy chuẩn cấu trúc Frontend ReactJS

> **Tài liệu dành cho nhóm phát triển frontend**  
> Repository: https://github.com/nguyenphuongtra/LibraHub  
> Phạm vi: `frontend/` • **ReactJS + JavaScript (.jsx/.js), không dùng TypeScript**  
> Kiến trúc đề xuất: **Feature-based + shared infrastructure** (phân theo nghiệp vụ, dùng chung các thành phần nền tảng).  
> Cơ sở đối chiếu: backend hiện có trên nhánh `main`, kiểm tra ngày 30/10/2026. Các thư mục frontend dưới đây là **đề xuất để triển khai**, chưa phải mã nguồn đã tồn tại.

## 1. Nguyên tắc thiết kế

1. Mỗi nghiệp vụ có `features/<feature>/` riêng để các thành viên làm độc lập, giảm xung đột Git.
2. `pages/` chỉ ghép giao diện và điều phối hook; `components/` hiển thị; `api/` là nơi gọi HTTP; không gọi Axios trực tiếp trong JSX của trang.
3. Các thành phần dùng lại nhiều nghiệp vụ đặt ở `src/components/`; thành phần riêng đặt trong `features/<feature>/components/`.
4. Mọi endpoint tập trung trong file API của feature và dùng chung `src/lib/axios.js`.
5. Role ở giao diện chỉ để điều hướng/ẩn nút; **backend luôn là nơi quyết định phân quyền**.
6. Không đưa JWT signing key, mật khẩu, connection string hoặc bất kỳ secret nào vào biến `VITE_`.
7. Chỉ tạo thư mục/file khi có chức năng thật; cây bên dưới là cấu trúc mục tiêu, không yêu cầu tạo hàng loạt file rỗng.

## 2. Stack đề xuất

| Công nghệ | Mục đích | Ghi chú |
|---|---|---|
| React 19 + Vite | UI và build | Đã có trong `frontend/package.json` |
| JavaScript ES Modules + JSX | Ngôn ngữ lập trình | **Không có `.ts` hoặc `.tsx`** |
| React Router | Routes và nested layouts | Cần cài thêm |
| Axios | HTTP client / interceptors | Cần cài thêm |
| TanStack Query | API cache, loading, invalidation | Đề xuất, cần cài thêm |
| React Hook Form + Zod | Form + validation | Đề xuất, cần cài thêm |
| CSS Modules hoặc Tailwind | Styling | **Chốt một cách** cho cả nhóm; CSS Modules là mặc định của tài liệu này |
| ESLint + Prettier | Đồng bộ code style | ESLint đã có; Prettier cần cài thêm |

Lệnh cài gói đề xuất từ `frontend/`:

```bash
npm install react-router-dom axios @tanstack/react-query react-hook-form zod @hookform/resolvers
npm install -D prettier
```

## 3. Cấu trúc thư mục mục tiêu

```text
LibraHub/
├── backend/                              # ASP.NET Core Web API (đã có)
└── frontend/
    ├── public/                           # Assets tĩnh không cần import
    ├── src/
    │   ├── app/                          # Khởi tạo app, route, provider
    │   │   ├── App.jsx
    │   │   ├── router.jsx
    │   │   └── providers.jsx
    │   ├── assets/                       # Ảnh, font, icon được import
    │   │   ├── images/
    │   │   └── icons/
    │   ├── components/                   # Component dùng chung
    │   │   ├── ui/                        # Button, Input, Modal, Badge...
    │   │   ├── common/                    # PageHeader, ConfirmDialog...
    │   │   └── feedback/                  # Loading, EmptyState, ErrorState
    │   ├── layouts/
    │   │   ├── PublicLayout.jsx          # Trang công khai
    │   │   ├── AuthLayout.jsx            # Đăng nhập/đăng ký
    │   │   ├── MemberLayout.jsx          # Không gian độc giả
    │   │   └── DashboardLayout.jsx       # Admin/Librarian
    │   ├── routes/
    │   │   ├── ProtectedRoute.jsx        # Kiểm tra đăng nhập
    │   │   └── RoleRoute.jsx             # Kiểm tra vai trò để điều hướng
    │   ├── lib/
    │   │   ├── axios.js                  # BaseURL, bearer token, error
    │   │   └── queryClient.js            # TanStack Query config
    │   ├── config/
    │   │   ├── env.js                    # Đọc VITE_API_BASE_URL
    │   │   ├── roles.js                  # Admin, Librarian, Member
    │   │   └── paths.js                  # Tên route tập trung
    │   ├── contexts/
    │   │   └── AuthContext.jsx           # Phiên người dùng đăng nhập
    │   ├── hooks/
    │   │   ├── useAuth.js
    │   │   └── useDebounce.js
    │   ├── utils/
    │   │   ├── formatDate.js
    │   │   ├── formatCurrency.js
    │   │   └── getApiError.js
    │   ├── features/                      # Mỗi nhóm nghiệp vụ độc lập
    │   │   ├── auth/
    │   │   │   ├── api/authApi.js
    │   │   │   ├── components/LoginForm.jsx
    │   │   │   ├── hooks/useLogin.js
    │   │   │   └── pages/
    │   │   │       ├── LoginPage.jsx
    │   │   │       └── RegisterPage.jsx
    │   │   ├── catalog/                  # Sách và danh mục hiển thị
    │   │   │   ├── api/booksApi.js
    │   │   │   ├── api/categoriesApi.js
    │   │   │   ├── api/authorsApi.js
    │   │   │   ├── api/publishersApi.js
    │   │   │   ├── components/BookCard.jsx
    │   │   │   ├── components/BookFilter.jsx
    │   │   │   ├── hooks/useBooks.js
    │   │   │   └── pages/
    │   │   │       ├── BookListPage.jsx
    │   │   │       └── BookDetailPage.jsx
    │   │   ├── book-management/          # Quản lý sách nội bộ
    │   │   │   ├── api/bookCopiesApi.js
    │   │   │   ├── api/bookAuthorsApi.js
    │   │   │   ├── components/BookForm.jsx
    │   │   │   └── pages/
    │   │   │       ├── ManageBooksPage.jsx
    │   │   │       ├── ManageCopiesPage.jsx
    │   │   │       └── ManageCategoriesPage.jsx
    │   │   ├── circulation/              # Mượn sách / trả sách
    │   │   │   ├── api/borrowingsApi.js
    │   │   │   ├── components/BorrowingTable.jsx
    │   │   │   └── pages/
    │   │   │       ├── BorrowingListPage.jsx
    │   │   │       ├── BorrowingDetailPage.jsx
    │   │   │       └── MyBorrowingsPage.jsx
    │   │   ├── reservations/             # Đặt trước sách
    │   │   │   ├── api/reservationsApi.js
    │   │   │   ├── components/ReservationForm.jsx
    │   │   │   └── pages/
    │   │   │       ├── ReservationListPage.jsx
    │   │   │       └── MyReservationsPage.jsx
    │   │   ├── acquisitions/             # Nhập sách, nguồn hàng
    │   │   │   ├── api/suppliersApi.js
    │   │   │   ├── api/importReceiptsApi.js
    │   │   │   ├── api/importDetailsApi.js
    │   │   │   ├── api/locationsApi.js
    │   │   │   └── pages/
    │   │   │       ├── SuppliersPage.jsx
    │   │   │       ├── ImportReceiptsPage.jsx
    │   │   │       └── LocationsPage.jsx
    │   │   ├── finance/                  # Tiền phạt / thanh toán / chính sách
    │   │   │   ├── api/finesApi.js
    │   │   │   ├── api/paymentsApi.js
    │   │   │   ├── api/finePoliciesApi.js
    │   │   │   ├── api/borrowingPoliciesApi.js
    │   │   │   ├── api/membershipsApi.js
    │   │   │   └── pages/
    │   │   │       ├── FinesPage.jsx
    │   │   │       ├── PaymentsPage.jsx
    │   │   │       └── MembershipsPage.jsx
    │   │   ├── users/
    │   │   │   ├── api/usersApi.js
    │   │   │   ├── api/rolesApi.js
    │   │   │   └── pages/
    │   │   │       ├── UsersPage.jsx
    │   │   │       ├── ProfilePage.jsx
    │   │   │       └── RolesPage.jsx
    │   │   ├── reviews/
    │   │   │   ├── api/reviewsApi.js
    │   │   │   └── components/ReviewList.jsx
    │   │   ├── notifications/
    │   │   │   ├── api/notificationsApi.js
    │   │   │   └── components/NotificationBell.jsx
    │   │   ├── files/
    │   │   │   ├── api/filesApi.js
    │   │   │   └── components/FileUploader.jsx
    │   │   ├── audit/
    │   │   │   ├── api/auditLogsApi.js
    │   │   │   └── pages/AuditLogsPage.jsx
    │   │   └── dashboard/
    │   │       └── pages/DashboardPage.jsx
    │   ├── styles/
    │   │   ├── globals.css
    │   │   └── variables.css
    │   └── main.jsx
    ├── .env.example
    ├── .gitignore
    ├── eslint.config.js
    ├── .prettierrc
    ├── index.html
    ├── package.json
    ├── package-lock.json
    └── vite.config.js
```

**Lưu ý:** Chỉ có một nơi giữ API theo từng endpoint. Ví dụ `catalog/api/booksApi.js` dùng cho cả trang danh mục và màn hình quản trị sách; `book-management/` import file đó, **không tạo `booksApi.js` thứ hai**. Các file `api/` dưới feature tương ứng là nguồn chân lý; nếu được dùng chung thì import trực tiếp.

## 4. Đối chiếu với backend LibraHub đã đọc

Backend hiện có các controller sau; các chức năng cụ thể cần tiếp tục kiểm tra method và DTO khi triển khai giao diện.

| Nhóm frontend | Backend controller | Phạm vi UI |
|---|---|---|
| `auth` | `AuthController` | đăng ký, đăng nhập, làm mới token, thu hồi token |
| `catalog` | `Books`, `Category`, `Authors`, `Publishers` | tra cứu và thông tin sách, danh mục, tác giả, NXB |
| `book-management` | `Books`, `BookCopies`, `BookAuthors`, `Category` | CRUD sách, bản sao, quan hệ tác giả |
| `circulation` | `Borrowings` | mượn, trả bản sao, lịch sử mượn |
| `reservations` | `Reservations` | đặt trước và quản lý đặt trước |
| `acquisitions` | `Suppliers`, `ImportReceipts`, `ImportDetails`, `Locations` | nhà cung cấp, phiếu nhập, vị trí |
| `finance` | `Fines`, `Payments`, `FinePolicies`, `BorrowingPolicies`, `Memberships` | phạt, thanh toán, chính sách, hạng thành viên |
| `users` | `Users`, `Roles` | người dùng, hồ sơ, gán vai trò |
| `reviews` | `Reviews` | đánh giá sách |
| `notifications` | `Notifications` | danh sách và trạng thái đã đọc |
| `files` | `Files` | upload và download file |
| `audit` | `AuditLogs` | nhật ký thao tác |
| `dashboard` | Chưa thấy `DashboardController` riêng | tổng hợp từ các API có sẵn; **không tự giả định API dashboard** |

### Các endpoint đã đối chiếu trực tiếp

| HTTP | Endpoint | Ghi chú |
|---|---|---|
| POST | `/api/auth/register` | đăng ký |
| POST | `/api/auth/login` | nhận token và thông tin user |
| POST | `/api/auth/refresh` | body `{ "refreshToken": "..." }` |
| POST | `/api/auth/revoke` | thu hồi refresh token |
| GET | `/api/Books?keyword=&categoryId=&publisherId=` | công khai |
| GET | `/api/Books/{id}` | công khai |
| POST/PUT/DELETE | `/api/Books` và `/api/Books/{id}` | Admin, Librarian |
| GET | `/api/Borrowings?userId=...` | Member chỉ xem dữ liệu của mình |
| POST | `/api/Borrowings` | Admin, Librarian |
| POST | `/api/Borrowings/{id}/copies/{bookCopyId}/return` | trả một bản sao |
| GET/POST | `/api/Reservations` | đăng nhập; Member được đặt trước |
| PUT/DELETE | `/api/Reservations/{id}` | Admin, Librarian |
| GET | `/api/BookCopies?bookId=...` | cần đăng nhập |
| GET | `/api/Notifications?isRead=false` | cần đăng nhập |
| PUT | `/api/Notifications/{id}/read` | đánh dấu đã đọc |
| PUT | `/api/Notifications/read-all?userId=...` | đánh dấu toàn bộ |
| GET | `/api/Fines?page=1&pageSize=20` | phân trang `{total,page,pageSize,items}` |
| GET | `/api/Payments?page=1&pageSize=20` | phân trang `{total,page,pageSize,items}` |
| POST | `/api/files` | multipart/form-data; Admin/Librarian; tối đa 10 MB theo service |
| GET | `/api/files/{id}` | download nhị phân, cần đăng nhập |
| GET | `/api/AuditLogs?page=1&pageSize=20` | Admin |
| PUT | `/api/Roles/users/{userId}` | Admin gán vai trò |
| PUT | `/api/Memberships/users/{userId}` | Admin/Librarian gán hạng |

ASP.NET Core định tuyến không phân biệt chữ hoa/thường, nhưng frontend nên dùng **đúng một chuẩn đường dẫn** như bảng và các API file; không đoán các endpoint chưa kiểm tra.

### Ma trận giao diện theo role

| Khu vực | Guest | Member | Librarian | Admin |
|---|---|---|---|---|
| Xem danh mục/sách | Có | Có | Có | Có |
| Đăng nhập/đăng ký | Có | — | — | — |
| Mượn của bản thân, đặt trước | — | Có | Theo API | Theo API |
| Lập phiếu mượn/trả | — | — | Có | Có |
| Quản lý sách và nhập sách | — | — | Có | Có |
| Quản lý vai trò | — | — | — | Có |
| Nhật ký audit | — | — | — | Có |

Quyền ở bảng nhằm **thiết kế menu**; đối với các trang còn lại phải dựa trên `[Authorize]` của từng controller/action. Ví dụ `Member` **không được tạo phiếu mượn** bằng `POST /api/Borrowings`, dù có thể xem phiếu của mình.

## 5. Trách nhiệm từng tầng frontend

```text
User click / submit
       ↓
Page.jsx (ghép layout + thao tác người dùng)
       ↓
Custom hook / TanStack Query (loading, cache, mutation)
       ↓
Feature API (định nghĩa endpoint, params, request payload)
       ↓
lib/axios.js (baseURL, Authorization, error, refresh)
       ↓
ASP.NET Core Controller → Service → Repository → SQL Server
       ↓
Response → Hook → Page/Component
```

- `pages/`: xử lý UI theo route; không dùng `axios.get()` trực tiếp.
- `components/`: các khối tái sử dụng, chỉ nhận props/callbacks; tránh biết chi tiết HTTP.
- `api/`: mỗi hàm tương ứng hành động có thật của backend (`getBooks`, `createBook`...).
- `hooks/`: tái sử dụng truy vấn, mutation, trạng thái form hoặc UI.
- `contexts/`: giữ thông tin session; không dùng Context để cache toàn bộ dữ liệu server.
- `lib/`: cấu hình toàn ứng dụng (Axios, query client).
- `config/`: enum role, route và cấu hình môi trường.
- `utils/`: hàm thuần, không có state hoặc side effect.

## 6. Quy định tích hợp API

### 6.1 `.env.example`

```dotenv
# URL backend, không bao gồm /api
VITE_API_BASE_URL=http://localhost:5000
```

**Phải thay URL và port bằng địa chỉ thực tế trong `backend/Properties/launchSettings.json` hoặc server đang chạy.** Không commit `.env.local`. Nếu Vite tại `http://localhost:5173` và API nằm ở origin khác, backend phải bật **CORS đúng origin** hoặc dùng dev proxy tại Vite. Trong `backend/Program.cs` được kiểm tra, **chưa thấy cấu hình `AddCors`/`UseCors`**.

### 6.2 `src/lib/axios.js` — ví dụ tối giản

```javascript
import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
});

// Mẫu tích hợp ban đầu. Production nên ưu tiên access token trong memory,
// refresh token qua HttpOnly Secure cookie khi backend hỗ trợ.
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // 401: hết phiên, không tự retry vô hạn.
    // 403: thiếu quyền, không tự logout.
    // 409: dữ liệu xung đột, yêu cầu reload trước khi thử lại.
    return Promise.reject(error);
  }
);
```

Ví dụ dùng `sessionStorage` chỉ để minh họa tích hợp API ở giai đoạn phát triển; token lưu trong Web Storage có thể bị lấy bởi JavaScript độc hại khi có XSS. Backend hiện nhận refresh token trong JSON, chưa có luồng HttpOnly cookie được xác nhận. Nếu nhóm chọn tự động refresh, **chỉ một request refresh chạy tại một thời điểm**, retry request gốc một lần và tránh vòng lặp khi `/api/auth/refresh` trả 401. Nên thống nhất chiến lược bảo mật với backend trước khi triển khai.

### 6.3 `src/features/catalog/api/booksApi.js`

```javascript
import { api } from '../../../lib/axios';

export const booksApi = {
  getAll: async (params = {}) => {
    const response = await api.get('/api/Books', { params });
    return response.data; // GET trả dữ liệu trực tiếp
  },

  getById: async (id) => {
    const response = await api.get(`/api/Books/${id}`);
    return response.data;
  },

  create: async (payload) => {
    const response = await api.post('/api/Books', payload);
    return response.data.data; // POST trả {message, data}
  },

  update: async (id, payload) => {
    const response = await api.put(`/api/Books/${id}`, payload);
    return response.data.data;
  },

  remove: async (id) => {
    await api.delete(`/api/Books/${id}`);
  },
};
```

### 6.4 `src/features/catalog/hooks/useBooks.js`

```javascript
import { useQuery } from '@tanstack/react-query';
import { booksApi } from '../api/booksApi';

export function useBooks(filters = {}) {
  return useQuery({
    queryKey: ['books', filters],
    queryFn: () => booksApi.getAll(filters),
  });
}
```

Sau thêm/sửa/xóa sách, gọi `queryClient.invalidateQueries({ queryKey: ['books'] })` để cập nhật dữ liệu. Với `GET /api/Books`, backend mới có `keyword`, `categoryId`, `publisherId`; **đừng tự gửi `page`/`pageSize` và mặc định backend sẽ phân trang**.

### 6.5 Xử lý response khác nhau

**Không dùng `response.data.data` cho tất cả endpoint.** Theo code:

- `GET /api/Books` → trực tiếp là danh sách; `POST /api/Books` → `{message, data}`.
- `POST /api/auth/login` → trực tiếp `{accessToken,refreshToken,accessTokenExpiresAt,userId,email,fullName,role}` (JSON mặc định camelCase).
- `GET /api/Fines` và `GET /api/Payments` → `{total,page,pageSize,items}`.
- `GET /api/files/{id}` → file nhị phân, nên dùng `responseType: 'blob'`.
- `DELETE` có endpoint trả `204 No Content`, endpoint khác trả thông báo JSON.

Mỗi `*Api.js` phải chuẩn hóa **tại boundary của feature**, giữ rõ kết quả trả về, không cố tự động `unwrap` toàn cục vì có thể làm sai contract.

### 6.6 Lỗi và phân quyền

- `400`: kiểm tra form, hiển thị thông báo hợp lệ.
- `401`: chưa đăng nhập/token không hợp lệ; xử lý refresh hoặc về trang login.
- `403`: đã đăng nhập nhưng không đủ quyền; hiển thị trang `Forbidden`.
- `404`: không có bản ghi; hiển thị Not Found.
- `409`: xung đột dữ liệu/nghiệp vụ; thông báo và hỗ trợ tải lại (đặc biệt nghiệp vụ mượn/trả).
- `500`: thông báo chung; không hiển thị exception nội bộ cho người dùng.

## 7. Routing khuyến nghị

```text
/                           Trang chủ
/books                      Danh sách sách công khai
/books/:id                  Chi tiết sách
/login                      Đăng nhập
/register                   Đăng ký
/member/profile             Hồ sơ (Member)
/member/borrowings          Lịch sử mượn cá nhân
/member/reservations        Đặt trước của tôi
/member/notifications       Thông báo
/dashboard                  Tổng quan nội bộ
/dashboard/books            Quản lý sách
/dashboard/book-copies      Quản lý bản sao
/dashboard/borrowings       Quản lý mượn trả
/dashboard/reservations     Quản lý đặt trước
/dashboard/imports          Quản lý phiếu nhập
/dashboard/suppliers        Nhà cung cấp
/dashboard/locations        Vị trí sách
/dashboard/fines            Tiền phạt
/dashboard/payments         Thanh toán
/dashboard/users            Quản lý độc giả/tài khoản
/dashboard/roles            Vai trò (Admin)
/dashboard/audit-logs       Nhật ký hệ thống (Admin)
*                           NotFoundPage
```

`ProtectedRoute` kiểm tra trạng thái đăng nhập; `RoleRoute` kiểm tra `role` thuộc `Admin`, `Librarian`, `Member`; `PublicLayout`, `MemberLayout` và `DashboardLayout` dùng `<Outlet />`. Tránh nhân ba code navbar/sidebar. Cần bảo đảm `role` được xác thực từ session server/token và không tin vào giá trị người dùng tự sửa ở local storage.

## 8. Naming convention và quy tắc import

| Loại | Quy tắc | Ví dụ |
|---|---|---|
| React component/page/layout | `PascalCase.jsx` | `BookDetailPage.jsx` |
| Hook | `useCamelCase.js` | `useBorrowings.js` |
| API client | `camelCaseApi.js` | `reservationsApi.js` |
| Tiện ích và config | `camelCase.js` | `formatDate.js` |
| Thư mục feature | `kebab-case` | `book-management/` |
| CSS Module | `ComponentName.module.css` | `BookCard.module.css` |
| Route | `kebab-case` | `/dashboard/book-copies` |

Quy tắc nhóm:

1. Không gọi API trong `components/ui/`; ưu tiên React function components.
2. Không copy component tương tự vào nhiều feature; trích shared component khi dùng lại thực sự.
3. Props và function đặt tên có nghĩa; tránh `data1`, `handleSomething`.
4. Dùng **đúng tên property của DTO JSON** (`bookId`, `categoryId`, `fullName`...), không đoán.
5. Dùng `async/await`; bắt lỗi mutation và hiển thị error hợp lý.
6. Các `GET` có filtering dùng query params (`{ params: { keyword, categoryId } }`).
7. API trả `409` cần refetch lại dữ liệu trước khi thao tác lần hai.
8. Không bypass role check UI, và không coi role check UI là bảo mật.
9. Không đẩy `.env.local`, secret, tài khoản mẫu có mật khẩu thật lên Git.
10. Trước PR phải chạy `npm run lint` và `npm run build`.

## 9. Phân chia công việc đề xuất cho nhóm 3 người

| Thành viên | Chủ sở hữu chính | Trang/module |
|---|---|---|
| **A — Public & Member** | `auth`, `catalog`, `reviews`, `reservations` (UI Member) | trang chủ, login/register, tìm sách, chi tiết sách, đặt trước |
| **B — Library Operations** | `book-management`, `circulation`, `acquisitions`, `files` | quản lý sách, bản sao, phiếu mượn/trả, nhập sách, upload |
| **C — Admin & Finance** | `users`, `finance`, `notifications`, `audit`, `dashboard` | quản lý user, vai trò, phạt, thanh toán, dashboard |

**Phần nền tảng (làm trước khi chia nhánh):** cả nhóm thống nhất một người phụ trách `app/`, `routes/`, `layouts/`, `lib/axios.js`, `contexts/AuthContext.jsx`, `config/` và quy tắc UI. Người A/B/C chỉ sửa shared file qua PR và được review bởi người phụ trách, tránh 3 người cùng sửa `router.jsx` hoặc Axios interceptor.

Quy trình nhóm:

```text
main (ổn định)
  ├── feature/auth-catalog
  ├── feature/book-circulation
  └── feature/admin-finance
       → Pull Request → Review → Merge main
```

Tên branch thực tế nên nhỏ hơn theo task (`feature/book-list`, `feature/borrow-return`), tránh branch dài sống quá lâu. Mỗi PR mô tả màn hình, endpoint dùng, role, screenshot và các bước test.

## 10. Checklist khi phát triển một tính năng

- [ ] Xác nhận controller, route, HTTP method, quyền và DTO backend.
- [ ] Tạo `features/<name>/api/` đúng endpoint và response shape.
- [ ] Tạo hook query/mutation, xử lý loading/error/empty.
- [ ] Tạo component và page, tách component hợp lý.
- [ ] Thêm route + menu theo role trong PR đã review.
- [ ] Có validate dữ liệu đầu vào và hiển thị lỗi từ API.
- [ ] Kiểm tra màn hình khi API 401/403/404/409.
- [ ] Kiểm tra responsive theo thiết kế Figma của nhóm.
- [ ] `npm run lint`, `npm run build` thành công.
- [ ] PR được review; không commit trực tiếp vào `main`.

## 11. Hạng mục cần phối hợp backend trước khi tích hợp

1. **CORS**: `Program.cs` hiện không thể hiện middleware CORS. Nếu React và API chạy khác origin, cần backend bật chính sách allowlist (hoặc cấu hình proxy dev).
2. **Auth/token storage**: thống nhất luồng refresh và logout; tốt nhất backend bổ sung cookie HttpOnly cho refresh token khi triển khai production.
3. **Response contract**: cân nhắc backend chuẩn hóa response để frontend không xử lý khác nhau ở các controller; hiện vẫn phải theo response thực tế.
4. **Phân trang**: endpoint Fines/Payments đã hỗ trợ `page`, `pageSize`; `GET Books` chưa thấy hỗ trợ.
5. **Dashboard**: backend chưa thấy controller chuyên dụng; chốt KPI và API sau, không tạo dashboard giả định.
6. **File upload**: phải đọc kỹ `FileUploadDto`, field name chính xác và `multipart/form-data`; không tự đặt `Content-Type` thủ công để Axios/browser sinh boundary.
7. **Authorization**: test role trên chính API thật; ví dụ Member không được POST Borrowings và không được PUT Reservations.

## 12. Hướng dẫn chuyển từ frontend hiện tại

Frontend ở repository hiện là Vite starter: `src/App.jsx`, `src/App.css`, `src/index.css`, `src/main.jsx`, `src/assets/`. Thứ tự thực hiện:

1. Giữ nguyên `package.json`, `vite.config.js`, `main.jsx`, rồi cài các thư viện ở mục 2.
2. Tạo `app/`, `routes/`, `lib/`, `config/`, `layouts/`, `components/` và `styles/`.
3. Chuyển logic `App.jsx` vào `app/App.jsx`, cập nhật `main.jsx` import `./app/App.jsx` và `./styles/globals.css`.
4. Tạo `router.jsx`, `providers.jsx`, `AuthContext.jsx` và cơ chế điều hướng theo role.
5. Tạo `catalog` + `auth` trước, xác nhận API hoạt động rồi mới mở rộng module.
6. Xóa các asset/logo Vite/React demo **nếu không sử dụng**; không xóa mã code đã phát triển của đồng đội.

---

**Quyết định kiến trúc:** với LibraHub nhóm 3 người, nên sử dụng **feature-based structure**, JavaScript + JSX, API file theo từng nghiệp vụ, TanStack Query cho dữ liệu từ server, một Axios instance chung và route có phân quyền. Cách này khớp với các module controller hiện tại, rõ ownership khi chia task, dễ mở rộng mà không tạo quá nhiều tầng trừu tượng cho đồ án.
