const prisma = require('../db');

async function findFreeComputers(zoneId) {
  return prisma.computer.findMany({
    where: {
      status: 'working',
      ...(zoneId ? { zone_id: zoneId } : {}),
      gaming_session: { none: { ended_at: null } },
    },
    include: { zone: true },
    orderBy: { inventory_number: 'asc' },
  });
}

async function getClientSessions(clientId, page = 1, pageSize = 10) {
  return prisma.gaming_session.findMany({
    where: { client_id: clientId },
    orderBy: { started_at: 'desc' },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: { computer: true, tariff: true },
  });
}

async function revenueByZoneMonth() {
  return prisma.$queryRaw`
    WITH session_cost AS (
      SELECT s.session_id,
             z.name AS zone_name,
             date_trunc('month', s.started_at) AS month,
             EXTRACT(EPOCH FROM (s.ended_at - s.started_at)) / 3600.0
               * s.hourly_price_at_start AS time_cost
      FROM gaming_session s
      JOIN computer c ON c.computer_id = s.computer_id
      JOIN zone z ON z.zone_id = c.zone_id
      WHERE s.ended_at IS NOT NULL
    ),
    product_cost AS (
      SELECT session_id, SUM(quantity * price_at_sale) AS products_total
      FROM session_product
      GROUP BY session_id
    )
    SELECT sc.zone_name,
           sc.month,
           COUNT(*)::int AS sessions_count,
           ROUND(SUM(sc.time_cost), 2)::float8 AS time_revenue,
           ROUND(SUM(COALESCE(pc.products_total, 0)), 2)::float8 AS product_revenue
    FROM session_cost sc
    LEFT JOIN product_cost pc ON pc.session_id = sc.session_id
    GROUP BY sc.zone_name, sc.month
    ORDER BY sc.month DESC, time_revenue DESC
  `;
}

module.exports = { findFreeComputers, getClientSessions, revenueByZoneMonth };