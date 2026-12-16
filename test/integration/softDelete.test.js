const { prisma, resetDb } = require('../helpers/db');
const { softDeleteClient } = require('../../src/services/clientService');

let client;

beforeEach(async () => {
  await resetDb();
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

async function createSession(clientId, ended) {
  const zone = await prisma.zone.create({
    data: { name: 'Std', cpu: 'i5', gpu: '3060', ram_gb: 16 },
  });
  const tariff = await prisma.tariff.create({
    data: { zone_id: zone.zone_id, name: 'Std', price_per_hour: 60 },
  });
  const computer = await prisma.computer.create({
    data: { zone_id: zone.zone_id, inventory_number: 'PC-01' },
  });
  const start = new Date(Date.now() - 2 * 3600000);
  return prisma.gaming_session.create({
    data: {
      client_id: clientId,
      computer_id: computer.computer_id,
      tariff_id: tariff.tariff_id,
      hourly_price_at_start: 60,
      started_at: start,
      ended_at: ended ? new Date(start.getTime() + 3600000) : null,
    },
  });
}

test('sets deleted_at and keeps session history', async () => {
  await createSession(client.client_id, true);
  const result = await softDeleteClient(client.client_id);
  expect(result.deleted_at).not.toBeNull();
  expect(await prisma.gaming_session.count({ where: { client_id: client.client_id } })).toBe(1);
});

test('rejects deleting client with an active session', async () => {
  await createSession(client.client_id, false);
  await expect(softDeleteClient(client.client_id)).rejects.toThrow('Client has an active session');
  const c = await prisma.client.findUnique({ where: { client_id: client.client_id } });
  expect(c.deleted_at).toBeNull();
});

test('rejects deleting the same client twice', async () => {
  await softDeleteClient(client.client_id);
  await expect(softDeleteClient(client.client_id)).rejects.toThrow('Client not found');
});