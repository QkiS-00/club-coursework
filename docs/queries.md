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

## Запит 2: виручка за зонами та місяцями

**Бізнес-питання:** скільки заробляє кожна зона клубу за місяцями: від часу гри та від продажів бару?

**SQL:** функція `revenueByZoneMonth` у `src/repositories/queries.js`.

```sql
WITH session_cost AS (
  SELECT s.session_id,
         z.name AS zone_name,
         date_trunc('month', s.started_at) AS month,
         EXTRACT(EPOCH FROM (s.ended_at - s.started_at)) / 3600.0
           * s.hourly_price_at_start AS time_cost
  FROM gaming_session s
  JOIN computer c ON c.computer_id = s.computer_id
  JOIN zone z ON z.zone_id = c.zone_id
  WHERE s.ended_at IS NOT NULL
),
product_cost AS (
  SELECT session_id, SUM(quantity * price_at_sale) AS products_total
  FROM session_product
  GROUP BY session_id
)
SELECT sc.zone_name,
       sc.month,
       COUNT(*)::int AS sessions_count,
       ROUND(SUM(sc.time_cost), 2)::float8 AS time_revenue,
       ROUND(SUM(COALESCE(pc.products_total, 0)), 2)::float8 AS product_revenue
FROM session_cost sc
LEFT JOIN product_cost pc ON pc.session_id = sc.session_id
GROUP BY sc.zone_name, sc.month
ORDER BY sc.month DESC, time_revenue DESC;
```

**Пояснення:**
- CTE `session_cost`: три `JOIN` (сеанс, комп'ютер, зона), вартість часу рахується як тривалість у годинах помножена на `hourly_price_at_start`. Беруться лише завершені сеанси.
- CTE `product_cost`: окремо підсумовує покупки по кожному сеансу, щоб не множити рядки при з'єднанні.
- `LEFT JOIN` залишає сеанси без покупок, а `COALESCE` замінює відсутню суму нулем.
- `GROUP BY` зона та місяць, `COUNT` сеансів, `SUM` двох видів виручки.
- Місяць отримуємо через `date_trunc('month', ...)`.

**Приклад виводу:**

| zone_name | month | sessions_count | time_revenue | product_revenue |
|-----------|-------|----------------|--------------|-----------------|
| VIP | 2026-03-01 | 12 | 2880.00 | 640.00 |
| Standard | 2026-03-01 | 30 | 3600.00 | 1120.00 |