const prisma = require('../../src/db');

async function resetDb() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE session_product, review, gaming_session, computer_game, tariff_price_history, tariff, computer, zone, game, product, client RESTART IDENTITY CASCADE'
  );
}

module.exports = { prisma, resetDb };