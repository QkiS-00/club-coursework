const { prisma, resetDb } = require('../helpers/db');
const { deleteProduct } = require('../../src/services/productService');

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

test('deletes a product without sales', async () => {
  const p = await prisma.product.create({
    data: { name: 'Кола', category: 'Напої', price: 35, stock_quantity: 5 },
  });
  await deleteProduct(p.product_id);
  const found = await prisma.product.findUnique({ where: { product_id: p.product_id } });
  expect(found).toBeNull();
});

test('rejects deleting a product that was sold', async () => {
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
  const p = await prisma.product.create({
    data: { name: 'Кола', category: 'Напої', price: 35, stock_quantity: 5 },
  });
  await prisma.session_product.create({
    data: {
      session_id: session.session_id,
      product_id: p.product_id,
      quantity: 1,
      price_at_sale: 35,
    },
  });

  await expect(deleteProduct(p.product_id)).rejects.toThrow('Product has sales');
  const found = await prisma.product.findUnique({ where: { product_id: p.product_id } });
  expect(found).not.toBeNull();
});

test('rejects unknown product', async () => {
  await expect(deleteProduct(9999)).rejects.toThrow('Product not found');
});