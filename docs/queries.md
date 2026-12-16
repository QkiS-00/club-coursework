# Аналітичні запити

## Запит 1: топ товарів за категоріями

Бізнес-питання: які товари приносять найбільшу виручку в кожній категорії бару?

SQL: функція topProductsByCategory у src/repositories/catalogQueries.js.

WITH sales AS (
  SELECT p.product_id,
         p.name,
         p.category,
         SUM(sp.quantity)::int AS units,
         SUM(sp.quantity * sp.price_at_sale)::float8 AS revenue
  FROM product p
  JOIN session_product sp ON sp.product_id = p.product_id
  GROUP BY p.product_id, p.name, p.category
),
ranked AS (
  SELECT product_id, name, category, units, revenue,
         ROW_NUMBER() OVER (
           PARTITION BY category
           ORDER BY revenue DESC, product_id
         )::int AS rank_in_category
  FROM sales
)
SELECT product_id, name, category, units, revenue, rank_in_category
FROM ranked
WHERE rank_in_category <= 3
ORDER BY category, rank_in_category;

Пояснення:
- CTE sales: JOIN таблиць product і session_product, групування за товаром, SUM кількості та виручки.
- Виручка рахується за price_at_sale (ціна на момент продажу), тому зміна ціни товару не псує історію.
- CTE ranked: віконна функція ROW_NUMBER() з PARTITION BY category нумерує товари всередині категорії за спаданням виручки. При однаковій виручці порядок задає product_id.
- Зовнішній запит залишає перші N місць у кожній категорії.
- Товари без продажів у результат не потрапляють (INNER JOIN).
- ROW_NUMBER дає унікальні номери навіть за рівних значень, а RANK дав би однаковий номер і пропустив наступні.

Приклад виводу (limit = 2):

| name | category | units | revenue | rank_in_category |
|------|----------|-------|---------|------------------|
| Кола | Напої | 5 | 175 | 1 |
| Енергетик | Напої | 2 | 110 | 2 |
| Чіпси | Снеки | 3 | 120 | 1 |