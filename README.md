# club-coursework

Backend для компьютерного клуба: клиенты, зоны, компьютеры, тарифы, игровые сеансы, игры и бар (товары). Курсовая по базам данных.

## Команда

- QkiS-00: схема БД, миграции, сеансы (открытие, закрытие), soft delete клиента, запросы по сеансам и выручке, Docker, документация
- xrycral: покупки, смена цены тарифа, удаление товара, каталог запросов, тесты

Подробнее в [CONTRIBUTIONS.md](CONTRIBUTIONS.md).

## Технологии

- JavaScript (Node.js 20+)
- PostgreSQL 16
- Prisma 6 (ORM и миграции)
- Jest (интеграционные тесты)
- Docker Compose

## Запуск

1. Клонируй репозиторий и установи зависимости:
   ```bash
   git clone https://github.com/QkiS-00/club-coursework.git
   cd club-coursework
   npm install
   cp .env.example .env
   ```
2. Подними базу и примени миграции:
   ```bash
   docker compose up -d db
   npx prisma migrate deploy
   ```
3. (Опционально) заполни демо-данными:
   ```bash
   npm run seed
   ```

## Тесты

Тесты идут в отдельной базе `club_test`, чтобы не стирать основные данные.

```bash
npm run test:prepare   # создать club_test и применить миграции
npm test               # все тесты
npx jest test/integration/closeSession.test.js   # один файл
```

Запуск тестов целиком в контейнере:

```bash
docker compose run --rm app
```

## Структура

```
prisma/            схема, миграции (SQL с CHECK и индексами), seed
src/db.js          единый клиент Prisma
src/services/      бизнес-логика (транзакции): сеансы, покупки, тарифы, клиенты, товары
src/repositories/  запросы на чтение и аналитика
test/integration/  интеграционные тесты
docs/              схема БД и описание аналитических запросов
```

## Примеры использования

```js
const { openSession, closeSession } = require('./src/services/sessionService');

const session = await openSession({
  clientId: 1, computerId: 1, tariffId: 1,
  items: [{ productId: 1, quantity: 2 }],
});
const bill = await closeSession(session.session_id);
// { hours, time_cost, products_cost, total }
```

## Документация

- [docs/schema.md](docs/schema.md): схема БД и решения по дизайну
- [docs/queries.md](docs/queries.md): аналитические запросы