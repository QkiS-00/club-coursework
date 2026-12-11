const { prisma, resetDb } = require('../helpers/db');

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

test('rejects invalid phone format', async () => {
  await expect(
    prisma.client.create({
      data: { last_name: 'Тест', first_name: 'Тест', phone: '12345', birth_date: new Date('2000-01-01') },
    })
  ).rejects.toThrow();
});

test('rejects negative product stock', async () => {
  await expect(
    prisma.product.create({ data: { name: 'X', category: 'Y', price: 10, stock_quantity: -1 } })
  ).rejects.toThrow();
});