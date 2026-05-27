# 📋 Руководство по демонстрации проекта MindBloom
### Практические работы №19–28 | Микросервисная архитектура

---

> **Для преподавателя:** Все компоненты запущены через Docker Compose. Студент демонстрирует живую систему. Время демонстрации: ~15–20 минут.

---

## 🚀 Шаг 0. Перед показом — убедиться что всё запущено

Открыть терминал в папке проекта и выполнить:

```bash
docker compose ps
```

Ожидаемый вывод — **все 10 контейнеров** имеют статус `Up`:

| Контейнер | Статус | Открытые порты |
|-----------|--------|----------------|
| `nginx` | Up | 80, **443** |
| `backend1` | Up | 3000 (внутри) |
| `backend2` | Up | 3000 (внутри) |
| `graphql` | Up | **4000** |
| `frontend` | Up | 80 (внутри) |
| `mongo` | Up | 27017 (внутри) |
| `redis` | Up | 6379 (внутри) |
| `rabbitmq` | Up | **15672** |
| `worker1` | Up | — |
| `worker2` | Up | — |

---

## 📌 Практика 19 — PostgreSQL (Реляционная БД)

**Что показать:** Таблицы `users`, `orders`, `refresh_tokens` созданы автоматически при старте контейнера.

### Способ 1 — Через логи контейнера:
```bash
docker compose logs backend2
```
Искать строки:
```
PostgreSQL: пользователи созданы
PostgreSQL: инициализирован
```

### Способ 2 — Через psql в контейнере:
```bash
docker exec -it $(docker ps -qf name=backend1) sh -c "node -e \"require('./db/postgres').initPostgres().then(()=>console.log('OK'))\""
```

### Способ 3 — pgAdmin или DBeaver (если установлен):
- Host: `localhost`, Port: `5432`
- DB: `practice24`, User: `postgres`, Password: `postgres`
- Показать таблицы: `users`, `orders`, `refresh_tokens`

**Что рассказать:** PostgreSQL используется для хранения чувствительных данных — паролей (bcrypt), JWT-сессий и финансовых транзакций. MongoDB используется для гибкого каталога курсов.

---

## 📌 Практика 20 — MongoDB (NoSQL)

**Что показать:** Коллекция курсов инициализируется автоматически.

```bash
docker compose logs backend2
```
Искать строку:
```
MongoDB: обучающие курсы созданы
```

**Показать в браузере:**  
Открыть **https://localhost** → войти как **student@mindbloom.ru / user123** → перейти в **"Каталог программ"**.

Видны 5 курсов из MongoDB:
- Осознанность и Медитация
- Эмоциональный Интеллект
- Тайм-Менеджмент
- Ораторское Мастерство
- Нейропластичность

**Что рассказать:** MongoDB хранит курсы с гибкой схемой — в будущем можно добавить поля "список уроков", "лектор", "видео-материалы" без изменения базы данных.

---

## 📌 Практика 21 — Redis (Кэширование)

**Что показать:** Заголовок `X-Cache` в ответе API.

### В браузере через DevTools:
1. Открыть **https://localhost** → F12 → вкладка **Network**
2. Войти в аккаунт
3. Перейти в раздел с курсами
4. Найти запрос `GET /api/products`
5. Показать заголовок ответа:
   - **Первый запрос:** `X-Cache: MISS` — данные взяты из MongoDB
   - **Второй запрос (обновить страницу):** `X-Cache: HIT` — ответ из Redis менее 2 мс

### Через curl:
```bash
curl -k -s -o /dev/null -w "%{http_code}" -D - https://localhost/api/products
```

**Что рассказать:** Redis кэширует список курсов на 60 секунд. При добавлении/изменении курса кэш автоматически инвалидируется, чтобы пользователи видели актуальные данные.

---

## 📌 Практика 22 — Nginx: HTTPS + Load Balancing

### Показать HTTPS:
Открыть **https://localhost** — браузер показывает замок (соединение зашифровано).

HTTP → HTTPS редирект:
```bash
curl -I http://localhost
```
Должен вернуть: `301 Moved Permanently` → `Location: https://localhost/`

### Показать Round Robin балансировку:
```bash
for i in 1 2 3 4; do curl -sk https://localhost/api/ping; echo ""; done
```

Или через логи — видно, что запросы чередуются между `backend1` и `backend2`:
```bash
docker compose logs backend1 backend2 --tail=20
```

### Показать конфиг Nginx:
```bash
cat nginx/nginx.conf
```
Объяснить блок `upstream backend { server backend1:3000; server backend2:3000; }`.

**Что рассказать:** Nginx принимает все HTTPS-запросы и распределяет их по Round Robin между двумя инстансами бэкенда. Если один упадет — второй продолжит работу.

---

## 📌 Практика 23 — Docker Compose (Оркестрация)

**Что показать:**
```bash
docker compose ps
cat docker-compose.yml
```

Указать на:
- 10 сервисов в единой внутренней сети `app-network`
- Зависимости (`depends_on`) — nginx стартует после backend, backend после mongo/redis/rabbitmq
- Переменные окружения и пробросы портов
- Multi-stage Dockerfile фронтенда (сборка node + финальный образ nginx)

```bash
cat frontend/Dockerfile
```

**Что рассказать:** Вся система поднимается одной командой `docker compose up --build`. Multi-stage build уменьшает размер production-образа фронтенда — не включает node_modules, только готовую сборку.

---

## 📌 Практика 24 — WebSocket / Socket.io (Реалтайм)

**Что показать:**

1. Открыть **https://localhost** в двух вкладках/браузерах
2. Войти в **один браузер** как `seller@mindbloom.ru / seller123`
3. Войти во **второй браузер** как `student@mindbloom.ru / user123`
4. В браузере продавца открыть вкладку управления курсами → добавить или изменить курс
5. Во втором браузере (студент) карточка каталога должна обновиться **без перезагрузки страницы**

В DevTools → Network → фильтр `WS` → показать соединение Socket.io.

**Что рассказать:** Когда продавец меняет количество мест на курсе, сервер рассылает Socket.io событие `availabilityAlertTriggered` всем подключенным клиентам. Это обеспечивает real-time синхронизацию без polling.

---

## 📌 Практика 25 — Web Push Notifications

**Что показать:**
1. Открыть **https://localhost** → войти как student
2. На странице каталога найти кнопку **"Подписаться на уведомления"**
3. Разрешить push в браузере
4. Войти в другом окне как seller и добавить новый курс с ключевым словом
5. Получить push-уведомление браузера даже при свёрнутой вкладке

В коде показать:
```bash
cat backend/services/push.service.js
cat backend/routes/push.routes.js
```

**Что рассказать:** Реализован Web Push API стандарт (VAPID ключи, Service Worker). Push доставляется через браузерный push-сервис даже когда вкладка закрыта.

---

## 📌 Практика 26 — GraphQL / Apollo Server

**Что показать:**  
Открыть **http://localhost:4000/graphql** (Apollo Sandbox)

### Запрос 1 — Получить все курсы:
```graphql
query GetCourses {
  products {
    id
    title
    price
    inStock
    category {
      name
    }
  }
}
```

### Запрос 2 — Получить все категории с курсами (вложенный резолвер):
```graphql
query GetCategories {
  categories {
    id
    name
    description
    products {
      title
      price
    }
  }
}
```

### Запрос 3 — Мутация: создать новый курс:
```graphql
mutation AddCourse {
  createProduct(
    title: "Публичные выступления"
    price: 2990
    description: "Курс риторики для начинающих"
    inStock: true
    categoryId: "3"
  ) {
    id
    title
    price
  }
}
```

Показать: слева **Documentation** панель с описанием всех типов и запросов.

**Что рассказать:** В отличие от REST, GraphQL позволяет клиенту запрашивать только нужные поля. Вложенные резолверы `Product.category` и `Category.products` демонстрируют связи "один-ко-многим".

---

## 📌 Практика 27 — RabbitMQ (Брокер сообщений)

### Показать Management UI:
Открыть **http://localhost:15672**  
Логин: `guest` / Пароль: `guest`

Показать:
- Вкладка **Queues** — очереди `tasks` и `tasks_dead`
- Вкладка **Connections** — подключённые воркеры

### Отправить тестовую задачу:
```bash
curl -sk -X POST https://localhost/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"type":"email","payload":{"to":"student@mindbloom.ru"}}'
```

Или через браузер (залогиниться → POST /api/tasks из DevTools).

### Показать логи воркеров:
```bash
docker compose logs worker1 worker2 --tail=30
```

Видно: задача принята воркером, обработана, или при ошибке — retry с задержкой, затем DLQ.

**Что рассказать:** Retry Logic: 3 попытки с экспоненциальной задержкой (1с → 2с → 4с). После 3 неудач задача в DLQ для ручного разбора. Воркеры работают независимо от API, не блокируя основные запросы.

---

## 📌 Практика 28 — Итоговая сборка (E-Commerce Platform)

### Полный пользовательский сценарий:

#### Сценарий А — Студент покупает курс:
1. Открыть **https://localhost**
2. Войти: `student@mindbloom.ru / user123`
3. Перейти в **"Каталог программ"** → убедиться что курсы загружены
4. Нажать **"Добавить в корзину"** на нескольких курсах
5. Корзина обновляется в реальном времени, сумма пересчитывается
6. Перейти в корзину → заполнить форму оплаты (тестовая карта: `4242 4242 4242 4242`)
7. Нажать **"Оплатить"** → заказ создан в PostgreSQL
8. Перейти в **"Мои заказы"** → видна история покупок

#### Сценарий Б — Преподаватель добавляет курс:
1. Войти: `seller@mindbloom.ru / seller123`
2. Перейти в **"Управление курсами"**
3. Нажать **"Добавить курс"** → заполнить форму
4. Курс появляется в каталоге (Redis кэш сброшен, MongoDB обновлена)
5. Во вкладке студента карточка появляется через WebSocket без перезагрузки

#### Сценарий В — Администратор управляет платформой:
1. Войти: `admin@mindbloom.ru / admin123`
2. Перейти в **"Пользователи"** → видна таблица всех пользователей с ролями
3. Нажать **"Заблокировать"** напротив student-аккаунта
4. В браузере студента → следующий запрос вернёт `403 Forbidden`, JWT-сессия отозвана
5. Разблокировать пользователя → студент снова может войти

---

## 🧪 Запуск автоматических тестов

```bash
cd backend
npm test
```

Ожидаемый вывод:
```
PASS tests/product.helper.test.js
PASS tests/user.helper.test.js

Test Suites: 2 passed, 2 total
Tests:       17 passed, 17 total
Coverage:    100% Statements | 100% Functions | 100% Lines
```

### Что проверяют тесты:
| Файл | Тесты |
|------|-------|
| `product.helper.test.js` | `toPublicProduct()`, `validateProductPayload()` — маппинг данных и валидация курсов |
| `user.helper.test.js` | `normalizeEmail()`, `isValidRole()`, `generateId()`, `toPublicUser()` — хелперы пользователей |

---

## 🔍 Быстрые проверочные команды

```bash
# Статус всех контейнеров
docker compose ps

# Логи всех сервисов в реальном времени
docker compose logs -f

# Логи конкретного сервиса
docker compose logs nginx
docker compose logs backend1
docker compose logs graphql
docker compose logs worker1

# Проверить Redis кэш
docker exec $(docker ps -qf name=redis) redis-cli KEYS "*"

# Проверить очереди RabbitMQ
docker exec $(docker ps -qf name=rabbitmq) rabbitmqctl list_queues

# Размер образов Docker
docker images | grep front5kr
```

---

## 🌐 Все доступные адреса

| Сервис | URL | Описание |
|--------|-----|----------|
| **MindBloom App** | https://localhost | Основное приложение (HTTPS) |
| **Apollo GraphQL** | http://localhost:4000/graphql | Интерактивная GraphQL песочница |
| **RabbitMQ Dashboard** | http://localhost:15672 | Мониторинг очередей (guest/guest) |

---

## ⚠️ Возможные вопросы преподавателя и ответы

**В: Зачем два бэкенда?**  
О: Round Robin балансировка. Если один упадёт — второй продолжает работу. Плюс горизонтальное масштабирование под нагрузкой.

**В: Зачем MongoDB и PostgreSQL одновременно?**  
О: Polyglot persistence. PostgreSQL — для строго структурированных данных (пользователи, транзакции) с ACID-гарантиями. MongoDB — для гибкого каталога курсов, который часто меняет структуру.

**В: Чем отличается GraphQL от REST?**  
O: REST возвращает фиксированную структуру, GraphQL — только запрошенные поля. Решает overfetching/underfetching, поддерживает вложенные запросы и самодокументирование через схему.

**В: Что происходит если RabbitMQ недоступен?**  
О: Воркеры повторяют попытку подключения 10 раз с интервалом 3 секунды. Если задача не обработана 3 раза — уходит в Dead Letter Queue.

**В: Как JWT блокировка работает?**  
О: При блокировке пользователя устанавливается флаг `is_blocked = true` в PostgreSQL. Middleware на каждом запросе проверяет этот флаг — если true, возвращает `403` и refresh_token удаляется.
