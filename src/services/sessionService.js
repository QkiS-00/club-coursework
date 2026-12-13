const prisma = require('../db');

async function openSession({ clientId, computerId, tariffId, items = [] }) {
  return prisma.$transaction(async (tx) => {
    const client = await tx.client.findFirst({
      where: { client_id: clientId, deleted_at: null },
    });
    if (!client) throw new Error('Client not found');

    const computer = await tx.computer.findUnique({ where: { computer_id: computerId } });
    if (!computer) throw new Error('Computer not found');
    if (computer.status !== 'working') throw new Error('Computer is under maintenance');

    const tariff = await tx.tariff.findUnique({ where: { tariff_id: tariffId } });
    if (!tariff || !tariff.is_active) throw new Error('Tariff not available');
    if (tariff.zone_id !== computer.zone_id) throw new Error('Tariff belongs to another zone');

    const session = await tx.gaming_session.create({
      data: {
        client_id: clientId,
        computer_id: computerId,
        tariff_id: tariffId,
        hourly_price_at_start: tariff.price_per_hour,
      },
    });

    for (const item of items) {
      const updated = await tx.product.updateMany({
        where: { product_id: item.productId, stock_quantity: { gte: item.quantity } },
        data: { stock_quantity: { decrement: item.quantity } },
      });
      if (updated.count === 0) {
        throw new Error('Not enough stock for product ' + item.productId);
      }
      const product = await tx.product.findUnique({ where: { product_id: item.productId } });
      await tx.session_product.create({
        data: {
          session_id: session.session_id,
          product_id: item.productId,
          quantity: item.quantity,
          price_at_sale: product.price,
        },
      });
    }
    
async function closeSession(sessionId) {
  return prisma.$transaction(async (tx) => {
    const session = await tx.gaming_session.findUnique({
      where: { session_id: sessionId },
    });
    if (!session) throw new Error('Session not found');
    if (session.ended_at) throw new Error('Session already closed');

    const endedAt = new Date();
    const res = await tx.gaming_session.updateMany({
      where: { session_id: sessionId, ended_at: null },
      data: { ended_at: endedAt },
    });
    if (res.count === 0) throw new Error('Session was closed by someone else');

    const items = await tx.session_product.findMany({ where: { session_id: sessionId } });
    const hours = (endedAt - session.started_at) / 3600000;
    const timeCost = Math.round(hours * Number(session.hourly_price_at_start) * 100) / 100;
    const productsCost = items.reduce((sum, i) => sum + i.quantity * Number(i.price_at_sale), 0);

    return {
      session_id: sessionId,
      hours: Math.round(hours * 100) / 100,
      time_cost: timeCost,
      products_cost: productsCost,
      total: Math.round((timeCost + productsCost) * 100) / 100,
    };
  });
}

module.exports = { openSession, closeSession };
    return tx.gaming_session.findUnique({
      where: { session_id: session.session_id },
      include: { client: true, computer: true, tariff: true, session_product: { include: { product: true } } },
    });
  });
}

module.exports = { openSession };