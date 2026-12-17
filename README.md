# club-coursework

Backend для комп'ютерного клубу: клієнти, зони, комп'ютери, тарифи, ігрові сеанси, ігри та бар (товари). Курсова робота з баз даних.

## Команда

- QkiS-00: схема БД, міграції, сеанси (відкриття, закриття), soft delete клієнта, запити по сеансах і виручці, Docker, документація
- xrycral: покупки, зміна ціни тарифу, видалення товару, каталог запитів, тести

Детальніше в [CONTRIBUTIONS.md](CONTRIBUTIONS.md).

## Технології

- JavaScript (Node.js 20+)
- PostgreSQL 16
- Prisma 6 (ORM і міграції)
- Jest (інтеграційні тести)
- Docker Compose

## Запуск

1. Клонуй репозиторій і встанови залежності:
   ```bash
   git clone https://github.com/QkiS-00/club-coursework.git
   cd club-coursework
   npm install
   cp .env.example .env
   ```
2. Підніми базу і застосуй міграції:
   ```bash
docker compose up -d --wait db
   npx prisma migrate deploy
   ```
3. (Опціонально) заповни демонстраційними даними:
   ```bash
   npm run seed
   ```

## Тести

Тести працюють в окремій базі `club_test`, щоб не стирати основні дані.

```bash
npm run test:prepare   # створити club_test і застосувати міграції
npm test               # усі тести
npx jest test/integration/closeSession.test.js   # один файл
```

Запуск усіх тестів у контейнері:

```bash
docker compose run --rm app
```

## Структура проєкту

```
prisma/            схема, міграції (SQL із CHECK та індексами), seed
src/db.js          єдиний клієнт Prisma
src/services/      бізнес-логіка (транзакції): сеанси, покупки, тарифи, клієнти, товари
src/repositories/  запити на читання та аналітика
test/integration/  інтеграційні тести
docs/              схема БД та опис аналітичних запитів
```

## Приклад використання

```js
const { openSession, closeSession } = require('./src/services/sessionService');

const session = await openSession({
  clientId: 1, computerId: 1, tariffId: 1,
  items: [{ productId: 1, quantity: 2 }],
});
const bill = await closeSession(session.session_id);
// { hours, time_cost, products_cost, total }
```

## Документація

- [docs/schema.md](docs/schema.md): схема БД та рішення щодо дизайну
- [docs/queries.md](docs/queries.md): аналітичні запити
   cp .env.example .env