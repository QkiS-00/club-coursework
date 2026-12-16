const { prisma, resetDb } = require('../helpers/db');
const {
  productsByCategory,
  searchGames,
} = require('../../src/repositories/catalogQueries');

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

test('productsByCategory filters by category and sorts by price desc', async () => {
  await prisma.product.createMany({
    data: [
      { name: 'Кола', category: 'Напої', price: 35, stock_quantity: 10 },
      { name: 'Енергетик', category: 'Напої', price: 55, stock_quantity: 10 },
      { name: 'Чіпси', category: 'Снеки', price: 40, stock_quantity: 10 },
    ],
  });
  const result = await productsByCategory('Напої');
  expect(result.map((p) => p.name)).toEqual(['Енергетик', 'Кола']);
});

test('productsByCategory paginates', async () => {
  await prisma.product.createMany({
    data: [
      { name: 'A', category: 'Напої', price: 30, stock_quantity: 1 },
      { name: 'B', category: 'Напої', price: 20, stock_quantity: 1 },
      { name: 'C', category: 'Напої', price: 10, stock_quantity: 1 },
    ],
  });
  const page1 = await productsByCategory('Напої', 1, 2);
  const page2 = await productsByCategory('Напої', 2, 2);
  expect(page1.map((p) => p.name)).toEqual(['A', 'B']);
  expect(page2.map((p) => p.name)).toEqual(['C']);
});

test('searchGames is case-insensitive', async () => {
  await prisma.game.createMany({
    data: [
      { title: 'Counter-Strike 2', genre: 'Shooter', age_rating: 16 },
      { title: 'Dota 2', genre: 'MOBA', age_rating: 12 },
    ],
  });
  const result = await searchGames('dota');
  expect(result).toHaveLength(1);
  expect(result[0].title).toBe('Dota 2');
});

test('searchGames skips soft-deleted games', async () => {
  await prisma.game.createMany({
    data: [
      { title: 'Dota 2', genre: 'MOBA', age_rating: 12 },
      { title: 'Dota Underlords', genre: 'Strategy', age_rating: 12, deleted_at: new Date() },
    ],
  });
  const result = await searchGames('dota');
  expect(result.map((g) => g.title)).toEqual(['Dota 2']);
});