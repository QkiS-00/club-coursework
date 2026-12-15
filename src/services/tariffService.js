const prisma = require('../db');

async function changeTariffPrice(tariffId, newPrice) {
  if (!(newPrice > 0)) throw new Error('Price must be positive');

  return prisma.$transaction(async (tx) => {
    const tariff = await tx.tariff.findUnique({ where: { tariff_id: tariffId } });
    if (!tariff) throw new Error('Tariff not found');
    if (Number(tariff.price_per_hour) === Number(newPrice)) {
      throw new Error('Price is the same');
    }

    const res = await tx.tariff.updateMany({
      where: { tariff_id: tariffId, price_per_hour: tariff.price_per_hour },
      data: { price_per_hour: newPrice },
    });
    if (res.count === 0) throw new Error('Tariff was changed by someone else, retry');

    await tx.tariff_price_history.create({
      data: {
        tariff_id: tariffId,
        old_price: tariff.price_per_hour,
        new_price: newPrice,
      },
    });

    return tx.tariff.findUnique({
      where: { tariff_id: tariffId },
      include: { price_history: true },
    });
  });
}

module.exports = { changeTariffPrice };