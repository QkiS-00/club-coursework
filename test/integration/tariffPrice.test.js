const { prisma, resetDb } = require('../helpers/db');
const { changeTariffPrice } = require('../../src/services/tariffService');

let tariff;

beforeEach(async () => {
  await resetDb();
  const zone = await prisma.zone.create({
    data: { name: 'Std', cpu: 'i5', gpu: '3060', ram_gb: 16 },
  });
  tariff = await prisma.tariff.create({
    data: { zone_id: zone.zone_id, name: 'Std', price_per_hour: 60 },
  });
});

afterAll(() => prisma.$disconnect());

test('changes price and writes one history record', async () => {
  const result = await changeTariffPrice(tariff.tariff_id, 80);
  expect(Number(result.price_per_hour)).toBe(80);
  expect(result.price_history).toHaveLength(1);
  expect(Number(result.price_history[0].old_price)).toBe(60);
  expect(Number(result.price_history[0].new_price)).toBe(80);
});

test('rejects zero price and keeps data unchanged', async () => {
  await expect(changeTariffPrice(tariff.tariff_id, 0)).rejects.toThrow('Price must be positive');
  const t = await prisma.tariff.findUnique({ where: { tariff_id: tariff.tariff_id } });
  expect(Number(t.price_per_hour)).toBe(60);
  expect(await prisma.tariff_price_history.count()).toBe(0);
});

test('rejects the same price', async () => {
  await expect(changeTariffPrice(tariff.tariff_id, 60)).rejects.toThrow('Price is the same');
  expect(await prisma.tariff_price_history.count()).toBe(0);
});

test('rejects unknown tariff', async () => {
  await expect(changeTariffPrice(9999, 70)).rejects.toThrow('Tariff not found');
});

test('old sessions keep their price after tariff change', async () => {
  const zoneId = tariff.zone_id;
  const computer = await prisma.computer.create({
    data: { zone_id: zoneId, inventory_number: 'PC-01' },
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

  await changeTariffPrice(tariff.tariff_id, 100);

  const s = await prisma.gaming_session.findUnique({ where: { session_id: session.session_id } });
  expect(Number(s.hourly_price_at_start)).toBe(60);
});