const { prisma, resetDb } = require('../helpers/db');
const { topProductsByCategory } = require('../../src/repositories/catalogQueries');

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

async function createSessionWithSales(sales) {
  const zone = await prisma.zone.create({
    data: { name: 'Std', cpu: 'i5', gpu: '3060', ram_gb: 16 },
  });
  const tariff = await prisma.tariff.create({
    data: { zone_id: zone.zone_id, name: 'Std', price_per_hour: 60 },
  });
  const computer = await prisma.computer.create({
    data: { zone_id: zone.zone_id, inventory_number: 'PC-01' },
  });
  const client = await prisma.client.create({
    data: {
      last_name: 'Тест',
      first_name: 'Клієнт',
      phone: '+380671112233',
      birth_date: new Date('2000-01-01'),
    },
  });
  const session = await prisma.gaming_session.create({
    data: {
      client_id: client.client_id,
      computer_id: computer.computer_id,
      tariff_id: tariff.tariff_id,
      hourly_price_at_start: 60,
    },
  });
  for (const s of sales) {
    const product = await prisma.product.create({
      data: { name: s.name, category: s.category, price: s.price, stock_quantity: 100 },
    });
    await prisma.session_product.create({
      data: {
        session_id: session.session_id,
        product_id: product.product_id,
        quantity: s.qty,
        price_at_sale: s.price,
      },
    });
  }
}

test('ranks by revenue and respects limit', async () => {
  await createSessionWithSales([
    { name: 'Кола', category: 'Напої', price: 35, qty: 5 },
    { name: 'Енергетик', category: 'Напої', price: 55, qty: 2 },
    { name: 'Вода', category: 'Напої', price: 20, qty: 1 },
    { name: 'Чіпси', category: 'Снеки', price: 40, qty: 3 },
  ]);
  const result = await topProductsByCategory(2);
  const drinks = result.filter((r) => r.category === 'Напої');
  const snacks = result.filter((r) => r.category === 'Снеки');
  expect(drinks.map((r) => r.name)).toEqual(['Кола', 'Енергетик']);
  expect(drinks.map((r) => r.rank_in_category)).toEqual([1, 2]);
  expect(drinks[0].revenue).toBe(175);
  expect(snacks).toHaveLength(1);
});

test('ignores products without sales', async () => {
  await prisma.product.create({
    data: { name: 'Невідомий', category: 'Напої', price: 10, stock_quantity: 5 },
  });
  const result = await topProductsByCategory(3);
  expect(result).toHaveLength(0);
});