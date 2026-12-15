const { prisma, resetDb } = require('../helpers/db');
const { closeSession } = require('../../src/services/sessionService');

let f;

beforeEach(async () => {
  await resetDb();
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
      started_at: new Date(Date.now() - 2 * 3600000),
    },
  });
  f = { session };
});

afterAll(() => prisma.$disconnect());

test('closes session and calculates time cost', async () => {
  const result = await closeSession(f.session.session_id);
  expect(result.time_cost).toBeCloseTo(120, 0);
  expect(result.products_cost).toBe(0);

  const s = await prisma.gaming_session.findUnique({
    where: { session_id: f.session.session_id },
  });
  expect(s.ended_at).not.toBeNull();
});

test('includes purchased products in total', async () => {
  const cola = await prisma.product.create({
    data: { name: 'Кола', category: 'Напої', price: 35, stock_quantity: 5 },
  });
  await prisma.session_product.create({
    data: {
      session_id: f.session.session_id,
      product_id: cola.product_id,
      quantity: 2,
      price_at_sale: 35,
    },
  });
  const result = await closeSession(f.session.session_id);
  expect(result.products_cost).toBe(70);
  expect(result.total).toBeCloseTo(190, 0);
});

test('rejects closing the same session twice', async () => {
  await closeSession(f.session.session_id);
  await expect(closeSession(f.session.session_id)).rejects.toThrow('Session already closed');
});

test('rejects unknown session', async () => {
  await expect(closeSession(9999)).rejects.toThrow('Session not found');
});