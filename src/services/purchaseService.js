const prisma = require('../db');

async function addPurchase(sessionId, items) {
  if (!items || items.length === 0) throw new Error('No items');

  return prisma.$transaction(async (tx) => {
    const session = await tx.gaming_session.findUnique({
      where: { session_id: sessionId },
    });
    if (!session) throw new Error('Session not found');
    if (session.ended_at) throw new Error('Session already closed');

    for (const item of items) {
      if (!(item.quantity > 0)) throw new Error('Quantity must be positive');

      const updated = await tx.product.updateMany({
        where: { product_id: item.productId, stock_quantity: { gte: item.quantity } },
        data: { stock_quantity: { decrement: item.quantity } },
      });
      if (updated.count === 0) {
        throw new Error('Not enough stock for product ' + item.productId);
      }

      const product = await tx.product.findUnique({
        where: { product_id: item.productId },
      });

      await tx.session_product.upsert({
        where: {
          session_id_product_id: { session_id: sessionId, product_id: item.productId },
        },
        create: {
          session_id: sessionId,
          product_id: item.productId,
          quantity: item.quantity,
          price_at_sale: product.price,
        },
        update: { quantity: { increment: item.quantity } },
      });
    }

    return tx.session_product.findMany({
      where: { session_id: sessionId },
      include: { product: true },
    });
  });
}

module.exports = { addPurchase };