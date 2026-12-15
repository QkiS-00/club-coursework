const prisma = require('../db');

async function productsByCategory(category, page = 1, pageSize = 10) {
  return prisma.product.findMany({
    where: { category },
    orderBy: { price: 'desc' },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });
}

async function searchGames(text) {
  return prisma.game.findMany({
    where: {
      deleted_at: null,
      title: { contains: text, mode: 'insensitive' },
    },
    orderBy: { title: 'asc' },
  });
}

async function topProductsByCategory(limit = 3) {
  return prisma.$queryRaw`
    WITH sales AS (
      SELECT p.product_id,
             p.name,
             p.category,
             SUM(sp.quantity)::int AS units,
             SUM(sp.quantity * sp.price_at_sale)::float8 AS revenue
      FROM product p
      JOIN session_product sp ON sp.product_id = p.product_id
      GROUP BY p.product_id, p.name, p.category
    ),
    ranked AS (
      SELECT product_id, name, category, units, revenue,
             ROW_NUMBER() OVER (
               PARTITION BY category
               ORDER BY revenue DESC, product_id
             )::int AS rank_in_category
      FROM sales
    )
    SELECT product_id, name, category, units, revenue, rank_in_category
    FROM ranked
    WHERE rank_in_category <= ${limit}
    ORDER BY category, rank_in_category
  `;
}

module.exports = { productsByCategory, searchGames, topProductsByCategory };