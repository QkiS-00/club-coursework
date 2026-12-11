const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE session_product, review, gaming_session, computer_game, tariff_price_history, tariff, computer, zone, game, product, client RESTART IDENTITY CASCADE'
  );

  await prisma.zone.createMany({
    data: [
      { name: 'Standard', cpu: 'Intel i5-12400F', gpu: 'RTX 3060', ram_gb: 16 },
      { name: 'VIP', cpu: 'Intel i7-13700K', gpu: 'RTX 4070', ram_gb: 32 },
    ],
  });

  await prisma.tariff.createMany({
    data: [
      { zone_id: 1, name: 'Стандарт', price_per_hour: 60 },
      { zone_id: 1, name: 'Нічний', price_per_hour: 40 },
      { zone_id: 2, name: 'VIP', price_per_hour: 120 },
    ],
  });

  await prisma.computer.createMany({
    data: [
      { zone_id: 1, inventory_number: 'PC-01' },
      { zone_id: 1, inventory_number: 'PC-02' },
      { zone_id: 1, inventory_number: 'PC-03' },
      { zone_id: 2, inventory_number: 'PC-04' },
      { zone_id: 2, inventory_number: 'PC-05' },
    ],
  });

  await prisma.client.createMany({
    data: [
      { last_name: 'Коваленко', first_name: 'Андрій', phone: '+380671112233', birth_date: new Date('2000-05-10') },
      { last_name: 'Шевченко', first_name: 'Олена', phone: '+380501234567', birth_date: new Date('1999-03-21') },
      { last_name: 'Бондар', first_name: 'Максим', phone: '+380931234567', birth_date: new Date('2004-08-15') },
    ],
  });

  await prisma.game.createMany({
    data: [
      { title: 'Counter-Strike 2', genre: 'Shooter', age_rating: 16 },
      { title: 'Dota 2', genre: 'MOBA', age_rating: 12 },
      { title: 'FIFA 24', genre: 'Sport', age_rating: 0 },
    ],
  });

  await prisma.product.createMany({
    data: [
      { name: 'Кола', category: 'Напої', price: 35, stock_quantity: 50 },
      { name: 'Чіпси', category: 'Снеки', price: 40, stock_quantity: 30 },
      { name: 'Енергетик', category: 'Напої', price: 55, stock_quantity: 20 },
    ],
  });
}

main()
  .then(() => console.log('Seed done'))
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());