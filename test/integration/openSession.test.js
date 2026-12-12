const { prisma, resetDb } = require('../helpers/db');
const { openSession } = require('../../src/services/sessionService');

let f;

beforeEach(async () => {
  await resetDb();
  const zone = await prisma.zone.create({ data: { name: 'Std', cpu: 'i5', gpu: '3060', ram_gb: 16 } });
  const tariff = await prisma.tariff.create({ data: { zone_id: zone.zone_id, name: 'Std', price_per_hour: 60 } });
  const computer = await prisma.computer.create({ data: { zone_id: zone.zone_id, inventory_number: 'PC-01' } });
  const client = await prisma.client.create({
    data: { last_name: 'Тест', first_name: 'Клієнт', phone: '+380671112233', birth_date: new Date('2000-01-01') },
  });
  const product = await prisma.product.create({ data: { name: 'Кола', category: 'Напої', price: 35, stock_quantity: 5 } });
  f = { zone, tariff, computer, client, product };
});

afterAll(() => prisma.$disconnect());

test('opens session with purchase and decreases stock', async () => {
  const s = await openSession({
    clientId: f.client.client_id,
    computerId: f.computer.computer_id,
    tariffId: f.tariff.tariff_id,
    items: [{ productId: f.product.product_id, quantity: 2 }],
  });
  expect(s.session_product).toHaveLength(1);
  expect(Number(s.hourly_price_at_start)).toBe(60);
  const p = await prisma.product.findUnique({ where: { product_id: f.product.product_id } });
  expect(p.stock_quantity).toBe(3);
});

test('rolls back everything when stock is insufficient', async () => {
  await expect(
    openSession({
      clientId: f.client.client_id,
      computerId: f.computer.computer_id,
      tariffId: f.tariff.tariff_id,
      items: [{ productId: f.product.product_id, quantity: 99 }],
    })
  ).rejects.toThrow('Not enough stock');
  expect(await prisma.gaming_session.count()).toBe(0);
});

test('does not allow two active sessions on one computer', async () => {
  const args = {
    clientId: f.client.client_id,
    computerId: f.computer.computer_id,
    tariffId: f.tariff.tariff_id,
  };
  await openSession(args);
  await expect(openSession(args)).rejects.toThrow();
});