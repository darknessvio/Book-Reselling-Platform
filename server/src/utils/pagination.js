function pageParam(req) {
  const p = parseInt(req.query.page, 10);
  return Number.isInteger(p) && p > 0 ? p : 1;
}
const paged = (items, total, page, size) => ({ items, page, pages: Math.max(1, Math.ceil(total / size)), total });
module.exports = { pageParam, paged, SIZE: { books: 12, orders: 10, sales: 10, admin: 20 } };
