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
- Gmail SMTP для обычного запуска с реальной доставкой писем;
- Mailpit для безопасного перехвата писем в отдельном режиме;
- постоянные Docker volumes для БД, тестовых писем и аватаров.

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
├── compose.yaml           Docker-стек с реальной SMTP-доставкой
├── compose.safe.yaml      безопасный SMTP-override с Mailpit
├── .env.example           пример параметров окружения
└── README.md
```

## Запуск через Docker

### Требования

- Docker Desktop с включённой WSL-интеграцией;
- Docker Compose.

### Настройка

Создайте локальный `.env` и заполните параметры PostgreSQL и Gmail:

```bash
cp .env.example .env
```

Для Gmail необходимо включить двухэтапную аутентификацию и создать пароль приложения. Обычный пароль аккаунта использовать нельзя. Адреса `SMTP_USERNAME` и `SMTP_FROM` должны принадлежать аккаунту отправителя:

```env
SMTP_HOST=smtp.gmail.com
SMTP_HOST_ADDRESS=108.177.14.108
SMTP_PORT=587
SMTP_USERNAME=your-account@gmail.com
SMTP_PASSWORD=your-google-app-password
SMTP_FROM=your-account@gmail.com
SMTP_AUTH=true
SMTP_STARTTLS_ENABLE=true
SMTP_STARTTLS_REQUIRED=true
```

`SMTP_HOST_ADDRESS` нужен в текущем окружении WSL/Docker Desktop: Docker не наследует пользовательскую запись `smtp.gmail.com` из WSL `/etc/hosts`. Если рабочий IP в `/etc/hosts` изменится, обновите эту переменную. В окружениях без такого ограничения параметр можно заменить актуальным IP, который возвращает локальный DNS.

Файл `.env` содержит секреты, игнорируется Git и не должен попадать в репозиторий.

### Обычный запуск: реальные письма

Из корня репозитория выполните:

```bash
docker compose up --build
```

Команда собирает и запускает PostgreSQL, backend и frontend. Коды подтверждения и восстановления пароля отправляются через Gmail на адрес пользователя. Liquibase применяет миграции автоматически при запуске backend.

После запуска доступны:

- приложение: <http://localhost:5173>;
- backend и Swagger UI: <http://localhost:8080/swagger-ui/index.html>.

### Безопасный запуск: Mailpit

Для разработки без отправки реальных писем используйте дополнительный Compose-файл:

```bash
docker compose -f compose.yaml -f compose.safe.yaml up --build
```

В этом режиме все письма перехватываются Mailpit независимо от адреса получателя. Открыть письмо и код можно по адресу <http://localhost:8025>.

При переключении режима сначала остановите текущий стек той же командой Compose с аргументом `down`. Для остановки безопасного режима:

```bash
docker compose -f compose.yaml -f compose.safe.yaml down
```

Остановить контейнеры:

```bash
docker compose down
```

Данные PostgreSQL и загруженные аватары сохраняются между запусками. В безопасном режиме отдельно сохраняются письма Mailpit. Чтобы удалить данные вместе с контейнерами:

```bash
docker compose down -v
```

Для безопасного режима используйте оба Compose-файла, чтобы удалить также volume Mailpit:

```bash
docker compose -f compose.yaml -f compose.safe.yaml down -v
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
