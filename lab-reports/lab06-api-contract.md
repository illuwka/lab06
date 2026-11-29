# Контракт API для ЛР 06 — `Feedback v2`

> **Статус Кроку 1:** виконано. Живий сервер Flask перевірено на `http://127.0.0.1:5000` (`Werkzeug/3.1.9`, заголовок відповідей `X-API-Version: 2.0`).

---

## 1. Базові адреси

- **Базовий URL сервера:** `http://127.0.0.1:5000`
- **Основний ресурс для `/api-demo`:** `/api/v2/feedback` (для same-origin запитів зі сторінки Flask достатньо відносної адреси `'/api/v2/feedback'`)
- **Swagger UI для ручної перевірки:** `http://127.0.0.1:5000/apidocs/`

---

## 2. Ендпоінти ресурсу `Feedback v2`

| Метод | Адреса | Призначення | Коди відповідей |
|---|---|---|---|
| `GET` | `/api/v2/feedback` | Отримати список відгуків із пагінацією (`?page=1&per_page=20`, `1 <= per_page <= 100`) | `200`, `400`, `500` |
| `GET` | `/api/v2/feedback/<int:feedback_id>` | Отримати один відгук за `id` | `200`, `404` |
| `POST` | `/api/v2/feedback` | Створити новий відгук (повертає заголовок `Location`) | `201`, `400`, `415`, `422`, `500` |
| `DELETE` | `/api/v2/feedback/<int:feedback_id>` | Видалити відгук за `id` | `204`, `404` |

---

## 3. Точні поля JSON-запиту (`POST /api/v2/feedback`)

Обов'язковий заголовок запиту: `Content-Type: application/json`.

| Поле | Тип | Обов'язковість | Правила валідації на бекенді (`routes/api_common.py`) |
|---|---|---|---|
| `name` | `string` | Обов'язкове | Непорожній рядок після `.strip()`, довжина `1..100` символів |
| `email` | `string` | Обов'язкове | Непорожній валідний email (`^[^@\s]+@[^@\s]+\.[^@\s]+$`), довжина до `254` символів |
| `message` | `string` | Обов'язкове | Непорожній рядок після `.strip()`, довжина `1..2000` символів |

**Приклад тіла запиту:**
```json
{
  "name": "Тест",
  "email": "test@example.com",
  "message": "Перевірка API v2"
}
```

---

## 4. Формати успішних відповідей

### `GET /api/v2/feedback` (`200 OK`)
> **Важливо для фронтенду:** API v2 повертає **об'єкт**, а не масив напряму — список лежить у полі `data.items`.

```json
{
  "api_version": "v2",
  "items": [
    {
      "id": 1,
      "name": "Тест",
      "email": "test@example.com",
      "message": "Перевірка API v2",
      "created_at": "2026-11-29 17:06:31"
    }
  ],
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 1,
    "pages": 1
  }
}
```

### `POST /api/v2/feedback` (`201 Created`)
Повертає створений об'єкт + заголовок `Location: /api/v2/feedback/<id>`:

```json
{
  "id": 1,
  "name": "Тест",
  "email": "test@example.com",
  "message": "Перевірка API v2",
  "created_at": "2026-11-29 17:06:31"
}
```

### `DELETE /api/v2/feedback/<id>` (`204 No Content`)
Порожнє тіло відповіді.

---

## 5. Формат помилок (`V2ErrorResponse`)

Усі помилки `/api/v2/...` мають єдину структуру:

```json
{
  "error": "Загальний текст помилки",
  "code": "ERROR_CODE",
  "status": 422,
  "details": {
    "field_name": "Повідомлення для конкретного поля"
  }
}
```
*(Поле `details` присутнє лише тоді, коли є деталізація по полях/параметрах — наприклад, `422` або `400 INVALID_QUERY`.)*

### Перевірені реальні відповіді з помилками:

- **`422 Unprocessable Entity`** (`VALIDATION_ERROR` — порожні або некоректні поля в `POST`):
  ```json
  {
    "error": "Помилка валідації вхідних даних.",
    "code": "VALIDATION_ERROR",
    "status": 422,
    "details": {
      "name": "Поле name обов'язкове й має бути непорожнім рядком.",
      "email": "Поле email обов'язкове й має містити коректний email.",
      "message": "Поле message обов'язкове й має бути непорожнім рядком."
    }
  }
  ```
- **`415 Unsupported Media Type`** (`UNSUPPORTED_MEDIA_TYPE` — відсутній `Content-Type: application/json`):
  ```json
  {
    "error": "Запит повинен мати заголовок Content-Type: application/json.",
    "code": "UNSUPPORTED_MEDIA_TYPE",
    "status": 415
  }
  ```
- **`400 Bad Request`** (`INVALID_JSON` / `INVALID_PAYLOAD` / `INVALID_QUERY` — битий JSON, не JSON-об'єкт або некоректні `page`/`per_page`).
- **`404 Not Found`** (`NOT_FOUND` — запис не знайдено):
  ```json
  {
    "error": "Відгук не знайдено.",
    "code": "NOT_FOUND",
    "status": 404
  }
  ```
- **`500 Internal Server Error`** (`DATABASE_ERROR` / `INTERNAL_SERVER_ERROR`).

---

## 6. Нотатки для реалізації JS-клієнта (Крок 2)

1. У `loadData()` після `const data = await response.json();` передавати у `displayData(...)` саме **`data.items`** (а не `data`).
2. У `getErrorText(response)` варто читати не лише `body.error`, а й об'єднувати значення з `body.details` (якщо є), щоб при `422` користувач бачив конкретну причину по полю.
3. Усі значення `item.name`, `item.email`, `item.message`, `item.created_at` виводити через `textContent` (не `innerHTML`).
