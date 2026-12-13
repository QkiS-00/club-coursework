const { prisma, resetDb } = require('../helpers/db');
const { addPurchase } = require('../../src/services/purchaseService');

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
    },
  });
  const cola = await prisma.product.create({
    data: { name: 'Кола', category: 'Напої', price: 35, stock_quantity: 5 },
  });
  const chips = await prisma.product.create({
    data: { name: 'Чіпси', category: 'Снеки', price: 40, stock_quantity: 3 },
  });
  f = { session, cola, chips };
});

afterAll(() => prisma.$disconnect());

test('buys two products and decreases both stocks', async () => {
  const result = await addPurchase(f.session.session_id, [
    { productId: f.cola.product_id, quantity: 2 },
    { productId: f.chips.product_id, quantity: 1 },
  ]);
  expect(result).toHaveLength(2);

  const cola = await prisma.product.findUnique({ where: { product_id: f.cola.product_id } });
  const chips = await prisma.product.findUnique({ where: { product_id: f.chips.product_id } });
  expect(cola.stock_quantity).toBe(3);
  expect(chips.stock_quantity).toBe(2);
});

test('rolls back first product when second has not enough stock', async () => {
  await expect(
    addPurchase(f.session.session_id, [
      { productId: f.cola.product_id, quantity: 1 },
      { productId: f.chips.product_id, quantity: 99 },
    ])
  ).rejects.toThrow('Not enough stock');

  const cola = await prisma.product.findUnique({ where: { product_id: f.cola.product_id } });
  expect(cola.stock_quantity).toBe(5);
  expect(await prisma.session_product.count()).toBe(0);
});

test('does not allow purchase in a closed session', async () => {
  await prisma.gaming_session.update({
    where: { session_id: f.session.session_id },
    data: { ended_at: new Date(Date.now() + 3600000) },
  });
  await expect(
    addPurchase(f.session.session_id, [{ productId: f.cola.product_id, quantity: 1 }])
  ).rejects.toThrow('Session already closed');
});

test('adding the same product twice increases quantity', async () => {
  await addPurchase(f.session.session_id, [{ productId: f.cola.product_id, quantity: 1 }]);
  await addPurchase(f.session.session_id, [{ productId: f.cola.product_id, quantity: 2 }]);
  const row = await prisma.session_product.findFirst({
    where: { session_id: f.session.session_id, product_id: f.cola.product_id },
  });
  expect(row.quantity).toBe(3);
});