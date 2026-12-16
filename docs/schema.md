# Схема бази даних

## ER-діаграма

```mermaid
erDiagram
    zone ||--o{ computer : has
    zone ||--o{ tariff : has
    client ||--o{ gaming_session : plays
    computer ||--o{ gaming_session : used_in
    tariff ||--o{ gaming_session : priced_by
    tariff ||--o{ tariff_price_history : logs
    gaming_session ||--o| review : gets
    gaming_session ||--o{ session_product : contains
    product ||--o{ session_product : sold_in
    computer ||--o{ computer_game : installs
    game ||--o{ computer_game : installed_on
```

## Таблиці

| Таблиця | Призначення | Ключові поля |
|---|---|---|
| `zone` | Зона клубу та конфігурація ПК (cpu, gpu, ram_gb) | PK `zone_id`, UNIQUE `name` |
| `computer` | Комп'ютер у зоні | PK `computer_id`, FK `zone_id`, UNIQUE `inventory_number`, `status` |
| `tariff` | Тариф зони | PK `tariff_id`, FK `zone_id`, UNIQUE (`zone_id`, `name`), `price_per_hour`, `is_active` |
| `tariff_price_history` | Історія зміни цін тарифу | PK `history_id`, FK `tariff_id` (CASCADE), `old_price`, `new_price` |
| `client` | Клієнт (ПІБ у трьох полях) | PK `client_id`, UNIQUE `phone`, `email`, `deleted_at` (soft delete) |
| `gaming_session` | Ігровий сеанс | PK `session_id`, FK `client_id`, `computer_id`, `tariff_id`, `hourly_price_at_start`, `ended_at` |
| `product` | Товар бару | PK `product_id`, UNIQUE `name`, `price`, `stock_quantity` |
| `session_product` | Покупки в сеансі (зв'язок M:N) | PK (`session_id`, `product_id`), `quantity`, `price_at_sale` |
| `game` | Гра | PK `game_id`, UNIQUE `title`, `age_rating`, `deleted_at` |
| `computer_game` | Встановлені ігри (зв'язок M:N) | PK (`computer_id`, `game_id`), CASCADE |
| `review` | Відгук на сеанс | PK `review_id`, UNIQUE `session_id` (один відгук на сеанс), `rating` |

## Обмеження (CHECK)

Prisma не описує CHECK, тому вони задані SQL-міграцією `add_check_constraints`:

- формат телефону `^\+380[0-9]{9}$` і вік клієнта від 14 років
- `age_rating` лише 0, 12, 16, 18
- ціни більші або рівні 0, залишок товару не від'ємний
- статус комп'ютера лише `working` або `maintenance`
- `ended_at` пізніше за `started_at`, `quantity > 0`, рейтинг відгуку від 1 до 5

## Індекси

- `uq_session_active_computer` і `uq_session_active_client`: часткові унікальні індекси `WHERE ended_at IS NULL`. На одному ПК і в одного клієнта може бути лише один активний сеанс, завершених скільки завгодно.
- `idx_session_client`, `idx_session_started_at`: швидкі вибірки сеансів клієнта та звіти за датами.
- `idx_product_category`: вибірка товарів за категорією.
- `idx_client_active`: частковий індекс за прізвищем активних клієнтів.

## Рішення щодо дизайну

- **3НФ.** Конфігурацію ПК (cpu, gpu, ram_gb) винесено в `zone`, бо вона залежала від зони, а не від комп'ютера (транзитивна залежність). ПІБ розділено на три поля (1НФ).
- **Знімок ціни.** Ціна копіюється в сеанс (`hourly_price_at_start`) і покупку (`price_at_sale`), тому зміна тарифу чи ціни товару не змінює історію.
- **Похідні значення не зберігаються.** Вартість сеансу обчислюється запитом, а чи зайнятий комп'ютер, визначається за `ended_at IS NULL`.
- **Soft delete** у `client` і `game` (поле `deleted_at`): запис лишається для аналітики. Товар видаляється фізично, лише якщо його не продавали.
- **Зовнішні ключі** без каскаду в основних зв'язках, щоб не можна було видалити клієнта із сеансами чи товар із продажами. CASCADE лише для зв'язкових і залежних записів (`computer_game`, `session_product`, `review`, `tariff_price_history`).

## Компроміси

- Правило «тариф сеансу з тієї самої зони, що й комп'ютер» схема не контролює, воно перевіряється в `openSession`.
- Для конкурентних оновлень використано оптимістичний підхід (`updateMany` з умовою на поточне значення) замість блокувань.