# AI Teacher + Kahoot-style Quiz (Next.js App Router)

Интерактивно приложение с:
- AI teacher chat (OpenAI API)
- AI генерация на тестове по тема
- Таймер за въпрос
- Автоматично преминаване към следващ въпрос
- Score система с бонус за бърз отговор
- Leaderboard (top 10 в localStorage)
- Модерен UI с Tailwind CSS

## Стартиране локално

```bash
cp .env.example .env.local
# Добави OPENAI_API_KEY
npm install
npm run dev
```

Отвори: http://localhost:3000

## API endpoints

### `POST /api/quiz`
Body:
```json
{
  "topic": "История на България",
  "numberOfQuestions": 6,
  "secondsPerQuestion": 20
}
```

### `POST /api/chat`
Body:
```json
{
  "messages": [
    { "role": "user", "content": "Обясни ми фотосинтеза" }
  ]
}
```

## Deploy във Vercel
1. Push в GitHub
2. Import project в Vercel
3. Добави env vars:
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` (по желание, default: `gpt-4.1-mini`)
4. Deploy

Приложението е съвместимо с Vercel (App Router + route handlers).
