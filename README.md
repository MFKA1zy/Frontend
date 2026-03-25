# Frontend for Vercel

Этот каталог можно публиковать как отдельный репозиторий для Vercel.

## Что должно быть в корне нового репозитория

- `package.json`
- `package-lock.json`
- `vite.config.js`
- `index.html`
- `src/`
- `public/`
- `.gitignore`

## Переменная окружения для Vercel

Добавь в Vercel:

```env
VITE_API_BASE_URL=https://your-backend.railway.app/api
```

После изменения переменных в Vercel нужен новый `Redeploy`.

## Локальный запуск

```powershell
npm install
npm run dev
```

## Production build

```powershell
npm run build
```

## Настройки проекта в Vercel

- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`

Если это отдельный репозиторий только для frontend, `Root Directory` указывать не нужно.
