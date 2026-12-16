const { prisma, resetDb } = require('../helpers/db');
const {
  findFreeComputers,
  getClientSessions,
  revenueByZoneMonth,
} = require('../../src/repositories/queries');

let zone, tariff, client;

beforeEach(async () => {
  await resetDb();
  zone = await prisma.zone.create({
    data: { name: 'Std', cpu: 'i5', gpu: '3060', ram_gb: 16 },
  });
  tariff = await prisma.tariff.create({
    data: { zone_id: zone.zone_id, name: 'Std', price_per_hour: 60 },
  });
  client = await prisma.client.create({
    data: {
      last_name: 'Тест',
      first_name: 'Клієнт',
      phone: '+380671112233',
      birth_date: new Date('2000-01-01'),
    },
  });
});

afterAll(() => prisma.$disconnect());

test('findFreeComputers skips busy and maintenance computers', async () => {
  await prisma.computer.create({
    data: { zone_id: zone.zone_id, inventory_number: 'PC-01' },
  });
  const busy = await prisma.computer.create({
    data: { zone_id: zone.zone_id, inventory_number: 'PC-02' },
  });
  await prisma.computer.create({
    data: { zone_id: zone.zone_id, inventory_number: 'PC-03', status: 'maintenance' },
  });
  await prisma.gaming_session.create({
    data: {
      client_id: client.client_id,
      computer_id: busy.computer_id,
      tariff_id: tariff.tariff_id,
      hourly_price_at_start: 60,
    },
  });
  const result = await findFreeComputers();
  expect(result.map((c) => c.inventory_number)).toEqual(['PC-01']);
});

test('getClientSessions paginates, newest first', async () => {
  const pc = await prisma.computer.create({
    data: { zone_id: zone.zone_id, inventory_number: 'PC-01' },
  });
  for (let day = 1; day <= 3; day++) {
    const start = new Date('2026-03-0' + day + 'T10:00:00Z');
    await prisma.gaming_session.create({
      data: {
        client_id: client.client_id,
        computer_id: pc.computer_id,
        tariff_id: tariff.tariff_id,
        hourly_price_at_start: 60,
        started_at: start,
        ended_at: new Date(start.getTime() + 3600000),
      },
    });
  }
  const page1 = await getClientSessions(client.client_id, 1, 2);
  const page2 = await getClientSessions(client.client_id, 2, 2);
  expect(page1).toHaveLength(2);
  expect(page2).toHaveLength(1);
  expect(page1[0].started_at.getTime()).toBeGreaterThan(page1[1].started_at.getTime());
});

test('revenueByZoneMonth sums time and product revenue', async () => {
  const pc = await prisma.computer.create({
    data: { zone_id: zone.zone_id, inventory_number: 'PC-01' },
  });
  const start = new Date('2026-03-10T10:00:00Z');
  const session = await prisma.gaming_session.create({
    data: {
      client_id: client.client_id,
      computer_id: pc.computer_id,
      tariff_id: tariff.tariff_id,
      hourly_price_at_start: 60,
      started_at: start,
      ended_at: new Date(start.getTime() + 2 * 3600000),
    },
  });
  const cola = await prisma.product.create({
    data: { name: 'Кола', category: 'Напої', price: 35, stock_quantity: 5 },
  });
  await prisma.session_product.create({
    data: {
      session_id: session.session_id,
      product_id: cola.product_id,
      quantity: 2,
      price_at_sale: 35,
    },
  });
  const rows = await revenueByZoneMonth();
  expect(rows).toHaveLength(1);
  expect(rows[0].zone_name).toBe('Std');
  expect(rows[0].sessions_count).toBe(1);
  expect(rows[0].time_revenue).toBe(120);
  expect(rows[0].product_revenue).toBe(70);
});