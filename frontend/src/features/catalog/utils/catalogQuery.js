import {
  formatRating,
  languageKey,
  languageLabel,
  normalizeText,
} from "./text";

export const SORT_OPTIONS = [
  { value: "relevance", label: "Phù hợp nhất" },
  { value: "newest", label: "Mới thêm vào" },
  { value: "year-desc", label: "Năm xuất bản mới nhất" },
  { value: "title", label: "Tên sách (A–Z)" },
  { value: "rating", label: "Đánh giá cao nhất" },
];
export const PAGE_SIZES = [8, 12, 24, 48];
export const RATING_OPTIONS = [4.5, 4, 3];
export const STOCK_OPTIONS = [
  { value: "available", label: "Còn sách" },
  { value: "out", label: "Hết sách" },
];
export const FILTER_KEYS = [
  "categories",
  "authors",
  "publisher",
  "yearFrom",
  "yearTo",
  "languages",
  "stock",
  "minRating",
];

const DEFAULT_PAGE_SIZE = PAGE_SIZES[0];

function toList(value) {
  if (Array.isArray(value))
    return value.filter(
      (item) => item && typeof item === "object" && !Array.isArray(item),
    );
  if (!value || typeof value !== "object") return [];

  for (const key of ["items", "data", "results"]) {
    const candidate = value[key];
    if (Array.isArray(candidate))
      return candidate.filter(
        (item) => item && typeof item === "object" && !Array.isArray(item),
      );
    const nested = toList(candidate);
    if (nested.length > 0) return nested;
  }
  return [];
}

/* ---------- URL <-> state ---------- */

function list(params, key) {
  return [...new Set(params.getAll(key).filter(Boolean))];
}
function number(params, key) {
  const raw = params.get(key);
  if (raw === null || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function parseCatalogParams(params) {
  const sort = params.get("sort");
  const pageSize = number(params, "size");
  const page = number(params, "page");
  return {
    keyword: (params.get("q") ?? "").trim(),
    categories: list(params, "category"),
    authors: list(params, "author"),
    publisher: params.get("publisher") || "",
    yearFrom: number(params, "from"),
    yearTo: number(params, "to"),
    languages: list(params, "lang"),
    stock: list(params, "stock").filter((value) =>
      STOCK_OPTIONS.some((option) => option.value === value),
    ),
    minRating: number(params, "rating"),
    sort: SORT_OPTIONS.some((option) => option.value === sort)
      ? sort
      : "relevance",
    view: params.get("view") === "list" ? "list" : "grid",
    page: page && page >= 1 ? Math.floor(page) : 1,
    pageSize: PAGE_SIZES.includes(pageSize) ? pageSize : DEFAULT_PAGE_SIZE,
  };
}

export function serializeCatalogParams(state) {
  state = state ?? {};
  const params = new URLSearchParams();
  if (typeof state.keyword === "string" && state.keyword)
    params.set("q", state.keyword);
  (Array.isArray(state.categories) ? state.categories : []).forEach((value) =>
    params.append("category", value),
  );
  (Array.isArray(state.authors) ? state.authors : []).forEach((value) =>
    params.append("author", value),
  );
  if (state.publisher) params.set("publisher", state.publisher);
  if (state.yearFrom !== null && state.yearFrom !== undefined)
    params.set("from", String(state.yearFrom));
  if (state.yearTo !== null && state.yearTo !== undefined)
    params.set("to", String(state.yearTo));
  (Array.isArray(state.languages) ? state.languages : []).forEach((value) =>
    params.append("lang", value),
  );
  (Array.isArray(state.stock) ? state.stock : []).forEach((value) =>
    params.append("stock", value),
  );
  if (state.minRating) params.set("rating", String(state.minRating));
  if (state.sort !== "relevance") params.set("sort", state.sort);
  if (state.view === "list") params.set("view", "list");
  if (state.page > 1) params.set("page", String(state.page));
  if (state.pageSize !== DEFAULT_PAGE_SIZE)
    params.set("size", String(state.pageSize));
  return params;
}

/* ---------- Làm giàu dữ liệu sách ---------- */

// Ghép sách với tác giả, điểm đánh giá và tồn kho (các nguồn này tải riêng).

export function enrichBooks(books, sources = {}) {
  const bookList = toList(books);
  const authorLinks = toList(sources?.bookAuthors);
  const reviewList = toList(sources?.reviews);
  const copyList = toList(sources?.copies);
  const authorsByBook = new Map();
  authorLinks.forEach((link) => {
    if (!link.bookId || !link.authorId) return;
    const current = authorsByBook.get(link.bookId) ?? [];
    current.push({ id: link.authorId, name: link.authorName });
    authorsByBook.set(link.bookId, current);
  });

  const ratingByBook = new Map();
  reviewList.forEach((review) => {
    if (!review.bookId || !Number.isFinite(Number(review.rating))) return;
    const current = ratingByBook.get(review.bookId) ?? { sum: 0, count: 0 };
    current.sum += Number(review.rating) || 0;
    current.count += 1;
    ratingByBook.set(review.bookId, current);
  });

  const stockByBook = new Map();
  copyList.forEach((copy) => {
    if (!copy.bookId) return;
    if (copy.status === "Lost") return;
    const current = stockByBook.get(copy.bookId) ?? { total: 0, available: 0 };
    current.total += 1;
    if (copy.status === "Available" && copy.condition !== "Damaged")
      current.available += 1;
    stockByBook.set(copy.bookId, current);
  });

  return bookList.map((book) => {
    const authors = authorsByBook.get(book.id) ?? [];
    const rating = ratingByBook.get(book.id);
    return {
      ...book,
      authors,
      rating: rating
        ? { average: rating.sum / rating.count, count: rating.count }
        : null,
      stock:
        sources?.copies != null
          ? (stockByBook.get(book.id) ?? { total: 0, available: 0 })
          : null,
      languageKey: languageKey(book.language),
      searchText: normalizeText(
        [
          book.title,
          book.isbn,
          authors.map((author) => author.name).join(" "),
        ].join(" "),
      ),
      titleText: normalizeText(book.title),
    };
  });
}

/* ---------- Lọc ---------- */

function keywordTokens(keyword) {
  return normalizeText(keyword).split(/\s+/).filter(Boolean);
}

function buildTests(filters, capabilities) {
  const tokens = keywordTokens(filters.keyword);
  const stockActive = capabilities.hasStock && filters.stock.length === 1;
  return {
    keyword: (book) => {
      const searchText =
        typeof book.searchText === "string"
          ? book.searchText
          : normalizeText(book.title);
      return tokens.every((token) => searchText.includes(token));
    },
    categories: (book) =>
      filters.categories.length === 0 ||
      filters.categories.includes(book.categoryId),
    authors: (book) =>
      filters.authors.length === 0 ||
      (Array.isArray(book.authors) &&
        book.authors.some(
          (author) => author && filters.authors.includes(author.id),
        )),
    publisher: (book) =>
      !filters.publisher || book.publisherId === filters.publisher,
    year: (book) =>
      (filters.yearFrom === null || book.publicationYear >= filters.yearFrom) &&
      (filters.yearTo === null || book.publicationYear <= filters.yearTo),
    languages: (book) =>
      filters.languages.length === 0 ||
      filters.languages.includes(book.languageKey),
    stock: (book) => {
      if (!stockActive) return true;
      const inStock = (book.stock?.available ?? 0) > 0;
      return filters.stock[0] === "available" ? inStock : !inStock;
    },
    rating: (book) => {
      if (!capabilities.hasRatings || !filters.minRating) return true;
      return book.rating !== null && book.rating.average >= filters.minRating;
    },
  };
}

// `skip` bỏ qua một nhóm lọc — dùng để đếm số lượng cho chính nhóm đó.
export function filterBooks(books, filters, capabilities, skip) {
  const safeFilters = {
    ...filters,
    keyword: typeof filters?.keyword === "string" ? filters.keyword : "",
    categories: Array.isArray(filters?.categories) ? filters.categories : [],
    authors: Array.isArray(filters?.authors) ? filters.authors : [],
    languages: Array.isArray(filters?.languages) ? filters.languages : [],
    stock: Array.isArray(filters?.stock) ? filters.stock : [],
    publisher: typeof filters?.publisher === "string" ? filters.publisher : "",
    yearFrom: Number.isFinite(filters?.yearFrom) ? filters.yearFrom : null,
    yearTo: Number.isFinite(filters?.yearTo) ? filters.yearTo : null,
    minRating: Number.isFinite(filters?.minRating) ? filters.minRating : null,
  };
  const safeCapabilities =
    capabilities && typeof capabilities === "object" ? capabilities : {};
  const tests = buildTests(safeFilters, safeCapabilities);
  const active = Object.entries(tests)
    .filter(([name]) => name !== skip)
    .map(([, test]) => test);
  return toList(books).filter((book) => active.every((test) => test(book)));
}

/* ---------- Facet (dữ liệu cho cột bộ lọc) ---------- */

function countBy(books, pick) {
  const counts = new Map();
  books.forEach((book) => {
    const entries = pick(book);
    entries.forEach(({ id, name }) => {
      if (!id) return;
      const current = counts.get(id) ?? { id, name, count: 0 };
      current.count += 1;
      counts.set(id, current);
    });
  });
  return counts;
}

function mergeUniverse(books, pick, counts) {
  // Danh sách đầy đủ lấy từ toàn bộ sách; số đếm lấy từ kết quả đã lọc theo các nhóm khác.
  const universe = countBy(books, pick);
  return [...universe.values()].map((entry) => ({
    id: entry.id,
    name: entry.name,
    total: entry.count,
    count: counts.get(entry.id)?.count ?? 0,
  }));
}

const byCountThenName = (a, b) =>
  b.count - a.count || a.name.localeCompare(b.name, "vi");
const byName = (a, b) => a.name.localeCompare(b.name, "vi");

export function buildFacets(books, filters, capabilities) {
  books = toList(books);
  const pickCategory = (book) => [
    { id: book.categoryId, name: book.categoryName || "Chưa phân loại" },
  ];
  const pickPublisher = (book) => [
    {
      id: book.publisherId,
      name: book.publisherName || "Chưa rõ nhà xuất bản",
    },
  ];
  const pickAuthors = (book) =>
    Array.isArray(book.authors) ? book.authors : [];
  const pickLanguage = (book) =>
    book.languageKey
      ? [
          {
            id: book.languageKey,
            name: languageLabel(book.languageKey, book.language),
          },
        ]
      : [];

  const categories = mergeUniverse(
    books,
    pickCategory,
    countBy(
      filterBooks(books, filters, capabilities, "categories"),
      pickCategory,
    ),
  ).sort(byName);
  const publishers = mergeUniverse(
    books,
    pickPublisher,
    countBy(
      filterBooks(books, filters, capabilities, "publisher"),
      pickPublisher,
    ),
  ).sort(byName);
  const authors = mergeUniverse(
    books,
    pickAuthors,
    countBy(filterBooks(books, filters, capabilities, "authors"), pickAuthors),
  ).sort(byCountThenName);
  const languages = mergeUniverse(
    books,
    pickLanguage,
    countBy(
      filterBooks(books, filters, capabilities, "languages"),
      pickLanguage,
    ),
  ).sort(byCountThenName);

  const stockBase = filterBooks(books, filters, capabilities, "stock");
  const stock = {
    available: stockBase.filter((book) => (book.stock?.available ?? 0) > 0)
      .length,
    out: stockBase.filter((book) => (book.stock?.available ?? 0) === 0).length,
  };

  const years = books
    .map((book) => book.publicationYear)
    .filter((year) => year > 0);
  const yearBounds = years.length
    ? { min: Math.min(...years), max: Math.max(...years) }
    : null;

  return { categories, publishers, authors, languages, stock, yearBounds };
}

/* ---------- Sắp xếp & phân trang ---------- */

function relevanceScore(book, tokens) {
  const titleText =
    typeof book.titleText === "string"
      ? book.titleText
      : normalizeText(book.title);
  const authors = Array.isArray(book.authors) ? book.authors : [];
  return tokens.reduce((score, token) => {
    let next = score;
    if (titleText.startsWith(token)) next += 4;
    else if (titleText.includes(token)) next += 3;
    if (
      normalizeText(authors.map((author) => author?.name).join(" ")).includes(
        token,
      )
    )
      next += 2;
    if (normalizeText(book.isbn).includes(token)) next += 1;
    return next;
  }, 0);
}

const compareTitle = (a, b) =>
  String(a.title ?? "").localeCompare(String(b.title ?? ""), "vi");

export function sortBooks(books, sort, keyword) {
  const tokens = keywordTokens(keyword);
  const sorted = toList(books);
  switch (sort) {
    case "newest":
      return sorted.sort(
        (a, b) =>
          new Date(b.createdAt) - new Date(a.createdAt) || compareTitle(a, b),
      );
    case "year-desc":
      return sorted.sort(
        (a, b) => b.publicationYear - a.publicationYear || compareTitle(a, b),
      );
    case "title":
      return sorted.sort(compareTitle);
    case "rating":
      return sorted.sort((a, b) => {
        const left = a.rating?.average ?? -1;
        const right = b.rating?.average ?? -1;
        return (
          right - left ||
          (b.rating?.count ?? 0) - (a.rating?.count ?? 0) ||
          compareTitle(a, b)
        );
      });
    default:
      if (!tokens.length) return sorted.sort(compareTitle);
      return sorted.sort(
        (a, b) =>
          relevanceScore(b, tokens) - relevanceScore(a, tokens) ||
          compareTitle(a, b),
      );
  }
}

export function paginate(items, page, pageSize) {
  items = Array.isArray(items) ? items : toList(items);
  page = Number.isFinite(Number(page))
    ? Math.max(1, Math.floor(Number(page)))
    : 1;
  pageSize = PAGE_SIZES.includes(Number(pageSize))
    ? Number(pageSize)
    : DEFAULT_PAGE_SIZE;
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  const start = (current - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: current,
    pageCount,
    total,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(start + pageSize, total),
  };
}

export function countActiveFilters(filters, yearBounds) {
  filters = filters ?? {};
  const yearActive = yearBounds
    ? (filters.yearFrom !== null && filters.yearFrom > yearBounds.min) ||
      (filters.yearTo !== null && filters.yearTo < yearBounds.max)
    : false;
  return (
    (Array.isArray(filters.categories) ? filters.categories.length : 0) +
    (Array.isArray(filters.authors) ? filters.authors.length : 0) +
    (Array.isArray(filters.languages) ? filters.languages.length : 0) +
    (Array.isArray(filters.stock) ? filters.stock.length : 0) +
    (filters.publisher ? 1 : 0) +
    (filters.minRating ? 1 : 0) +
    (yearActive ? 1 : 0)
  );
}

/* ---------- Chip bộ lọc đang áp dụng ---------- */

export function isYearFilterActive(filters, yearBounds) {
  if (!filters || !yearBounds) return false;
  return (
    (filters.yearFrom !== null && filters.yearFrom > yearBounds.min) ||
    (filters.yearTo !== null && filters.yearTo < yearBounds.max)
  );
}

// Mỗi chip mang theo `patch` — phần trạng thái cần đổi để gỡ chính bộ lọc đó.
export function buildActiveChips(filters, facets, capabilities) {
  filters = filters ?? {};
  facets = facets ?? {};
  capabilities = capabilities ?? {};
  const chips = [];
  const nameOf = (list, id, fallback) =>
    toList(list).find((entry) => entry.id === id)?.name ?? fallback;

  if (filters.keyword)
    chips.push({
      id: "keyword",
      label: filters.keyword,
      patch: { keyword: "" },
    });
  (Array.isArray(filters.categories) ? filters.categories : []).forEach((id) =>
    chips.push({
      id: `category:${id}`,
      label: nameOf(facets.categories, id, "Thể loại đã chọn"),
      patch: { categories: filters.categories.filter((value) => value !== id) },
    }),
  );
  (Array.isArray(filters.authors) ? filters.authors : []).forEach((id) =>
    chips.push({
      id: `author:${id}`,
      label: nameOf(facets.authors, id, "Tác giả đã chọn"),
      patch: { authors: filters.authors.filter((value) => value !== id) },
    }),
  );
  if (filters.publisher) {
    chips.push({
      id: "publisher",
      label: nameOf(
        facets.publishers,
        filters.publisher,
        "Nhà xuất bản đã chọn",
      ),
      patch: { publisher: "" },
    });
  }
  if (isYearFilterActive(filters, facets.yearBounds)) {
    const from = filters.yearFrom ?? facets.yearBounds.min;
    const to = filters.yearTo ?? facets.yearBounds.max;
    chips.push({
      id: "year",
      label: `Xuất bản ${from}–${to}`,
      patch: { yearFrom: null, yearTo: null },
    });
  }
  (Array.isArray(filters.languages) ? filters.languages : []).forEach((id) =>
    chips.push({
      id: `lang:${id}`,
      label: nameOf(facets.languages, id, id),
      patch: { languages: filters.languages.filter((value) => value !== id) },
    }),
  );
  if (capabilities.hasStock) {
    (Array.isArray(filters.stock) ? filters.stock : []).forEach((id) =>
      chips.push({
        id: `stock:${id}`,
        label: STOCK_OPTIONS.find((option) => option.value === id)?.label ?? id,
        patch: { stock: filters.stock.filter((value) => value !== id) },
      }),
    );
  }
  if (capabilities.hasRatings && filters.minRating) {
    chips.push({
      id: "rating",
      label: `★ ${formatRating(filters.minRating)} trở lên`,
      patch: { minRating: null },
    });
  }
  return chips;
}
