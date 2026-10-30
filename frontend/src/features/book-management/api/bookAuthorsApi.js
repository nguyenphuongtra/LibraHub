import { api } from "../../../lib/axios";

export const bookAuthorsApi = {
  getAll: async ({ bookId, authorId } = {}, { signal } = {}) =>
    (
      await api.get("/api/book-authors", {
        params: { bookId, authorId },
        signal,
      })
    ).data,
  create: async (payload) =>
    (await api.post("/api/book-authors", payload)).data.data,
  remove: async (bookId, authorId) => {
    await api.delete(
      `/api/book-authors/${encodeURIComponent(bookId)}/${encodeURIComponent(authorId)}`,
    );
  },
};
