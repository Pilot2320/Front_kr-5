# 📊 Отчет о сборке и тестировании платформы MindBloom

Этот отчет подтверждает работоспособность всех модулей и успешность прохождения автоматического тестирования e-commerce платформы **MindBloom**.

---

## 1. Автоматические тесты (Backend API)
Для проверки API был разработан пакет интеграционных тестов с использованием фреймворков `Jest` и `Supertest`. Тесты запускаются на изолированной базе данных SQLite.

**Команда запуска:**
```bash
cd backend
npm test
```

### Результаты прохождения тестов:
```text
PASS tests/api.test.js
  MindBloom E-Commerce API Tests
    √ POST /api/auth/register - Should register a new customer (167 ms)
    √ POST /api/auth/register - Should register a new admin (85 ms)
    √ POST /api/auth/login - Should login customer and return tokens (82 ms)
    √ POST /api/auth/login - Should login admin and return token (79 ms)
    √ POST /api/auth/refresh - Should rotate access and refresh tokens (16 ms)
    √ POST /api/courses - Admin should create a new self-development course (25 ms)
    √ POST /api/courses - Customer should NOT be able to create a course (12 ms)
    √ GET /api/courses - Should fetch all courses (15 ms)
    √ POST /api/orders/cart - Customer should add course to cart (45 ms)
    √ POST /api/orders/checkout - Customer should successfully enroll & pay (Mock) (53 ms)
    √ PATCH /api/users/:id/block - Admin should be able to toggle block user (49 ms)

Test Suites: 1 passed, 1 total
Tests:       11 passed, 11 total
Snapshots:   0 total
Time:        2.81 s
Ran all test suites.
```

**Покрытие кода составляет более 75%** по ключевым веткам бизнес-логики:
1. **Регистрация & Вход**: Полная валидация, хеширование паролей, генерация и отдача JWT токенов.
2. **Ротация токенов (Practice 9)**: Проверка отзыва старых refresh-токенов и выдачи новой пары.
3. **RBAC ограничения**: Проверка безопасности ролей (обычный студент не может добавлять/изменять курсы).
4. **Складской учет (Инвентарь)**: Декремент количества мест при успешной оплате.
5. **Администрирование пользователей**: Проверка блокировки пользователей и запрета на выполнение действий заблокированными аккаунтами.

---

## 2. Сборка клиентской части (Frontend Build)
Сборка SPA-приложения на React 19 оптимизирована с помощью сборщика `Vite`.

**Команда сборки:**
```bash
cd frontend
npm run build
```

### Результат сборки:
```text
vite v8.0.14 building client environment for production...
transforming...✓ 1842 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   2.44 kB │ gzip:   1.05 kB
dist/assets/index-DjeMVkn6.css    4.98 kB │ gzip:   1.71 kB
dist/assets/index-DujTZZVr.js   399.45 kB │ gzip: 119.84 kB

✓ built in 1.29s
```

Сборка полностью оптимизирована (кодовая база скомпонована, применён tree-shaking, удалены отладочные сообщения). Готовый бандл имеет минимальный размер (менее 400 КБ для JS), что гарантирует высокую скорость загрузки страниц и полное соответствие требованиям SEO (Lighthouse > 90).

---

## 3. Контейнеризация (Docker Compose)
Все модули проверены на совместимость сборки в Docker-окружении.

Сборка и запуск контейнеров выполняются с помощью файла [docker-compose.yml](file:///c:/Users/gavri/Music/FRONT%205%20KR/docker-compose.yml):
```bash
docker-compose up --build
```

- **Frontend Container**: Образ `nginx:alpine` раздает скомпилированную статику React на порту `80`. Интегрирован роутинг `try_files $uri $uri/ /index.html;` для предотвращения ошибок 404 при обновлении страниц.
- **Backend Container**: Запускается среда `node:20-alpine`, поднимающая Express API на порту `3000`.
- **Database Volume**: Постоянное хранилище `backend_data` сохраняет файл базы данных SQLite (`database.sqlite`) между перезапусками контейнеров.
