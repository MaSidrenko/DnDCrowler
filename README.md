# PartyForge

PartyForge — веб-приложение для создания персонажей, поиска игровых групп и управления кампаниями для настольных ролевых игр.

## Возможности

### Аккаунт

- регистрация и вход через серверную HTTP-сессию;
- подтверждение email и повторная отправка кода;
- восстановление и изменение пароля;
- редактирование имени и аватара;
- роли `USER` и `ADMIN`.

### Персонажи

- создание и редактирование листа персонажа;
- характеристики, раса, класс, уровень, навыки и эффекты;
- публичные и приватные персонажи;
- поиск публичных персонажей.

### Кампании

- создание и редактирование кампании;
- публикация, запуск, завершение и отмена;
- публичный каталог с фильтрами;
- заявки с выбранным персонажем;
- принятие и отклонение заявок;
- управление участниками кампании.

### Администрирование

- просмотр системной сводки;
- блокировка и разблокировка пользователей;
- скрытие и восстановление кампаний;
- журнал действий модераторов.

## Технологии

### Backend

- Java 21;
- Spring Boot 4;
- Spring Web MVC и Spring Security;
- Spring Data JPA и Hibernate;
- Liquibase;
- PostgreSQL 18;
- Maven.

### Frontend

- React;
- TypeScript;
- Vite;
- React Router;
- Vitest и Playwright;
- Nginx для контейнерного запуска.

### Локальная инфраструктура

- Docker Compose;
- PostgreSQL;
- Mailpit для перехвата тестовых писем;
- постоянные Docker volumes для БД, писем и аватаров.

## Архитектура

Backend следует hexagonal architecture (Ports and Adapters):

```text
domain        бизнес-модели и правила
application   сценарии, входные и выходные порты
adapter/in    REST-контроллеры
adapter/out   JPA, файловое хранилище и SMTP
```

Доменный слой не зависит от Spring, HTTP, JPA или PostgreSQL. Liquibase является единственным способом изменения схемы базы данных.

Frontend обращается к backend через REST API. При контейнерном запуске Nginx раздаёт React-приложение и проксирует `/api` в Spring Boot, поэтому сессии и CSRF работают в одном origin.

## Структура проекта

```text
DnDCrowler/
├── backend/dnd-backend/   Spring Boot backend
├── frontend/              React frontend
├── compose.yaml           локальный Docker-стек
├── .env.example           пример параметров окружения
└── README.md
```

## Запуск через Docker

### Требования

- Docker Desktop с включённой WSL-интеграцией;
- Docker Compose.

### Запуск

Из корня репозитория выполните:

```bash
docker compose up --build
```

Команда собирает и запускает PostgreSQL, backend, frontend и Mailpit. Liquibase применяет миграции автоматически при запуске backend.

После запуска доступны:

- приложение: <http://localhost:5173>;
- backend и Swagger UI: <http://localhost:8080/swagger-ui/index.html>;
- тестовые письма: <http://localhost:8025>.

Письма из контейнерного backend не отправляются во внешний SMTP, а сохраняются в Mailpit. Код подтверждения email или восстановления пароля можно открыть через его веб-интерфейс.

Остановить контейнеры:

```bash
docker compose down
```

Данные PostgreSQL, Mailpit и загруженные аватары сохраняются между запусками. Чтобы удалить их вместе с контейнерами:

```bash
docker compose down -v
```

`down -v` безвозвратно удаляет локальные данные Docker-окружения.

Порты и данные PostgreSQL можно переопределить в корневом `.env`:

```env
POSTGRES_DB=partyforge
DB_USERNAME=partyforge
DB_PASSWORD=partyforge
FRONTEND_PORT=5173
BACKEND_PORT=8080
MAILPIT_PORT=8025
```

## Нативный запуск

Для запуска без Docker понадобятся Java 21, Node.js 22, npm и PostgreSQL 18.

Создайте `.env` из примера и укажите подключение к PostgreSQL и SMTP:

```bash
cp .env.example .env
```

Backend:

```bash
cd backend/dnd-backend
./mvnw spring-boot:run
```

Frontend в отдельном терминале:

```bash
cd frontend
npm ci
npm run dev
```

Vite проксирует `/api` на `http://localhost:8080`.

## Проверки

Backend:

```bash
cd backend/dnd-backend
./mvnw test
```

Интеграционные backend-тесты используют Testcontainers и требуют запущенный Docker.

Frontend:

```bash
cd frontend
npm run lint
npm test
npm run build
npm run test:e2e
```

## Роли

### Guest

- просматривает каталог опубликованных кампаний;
- открывает публичные страницы кампаний.

### User

- управляет профилем и персонажами;
- создаёт и ведёт кампании;
- отправляет заявки и отслеживает их статус;
- управляет собственным участием в игровых группах.

### Administrator

- модерирует пользователей и кампании;
- просматривает журнал действий модераторов.
