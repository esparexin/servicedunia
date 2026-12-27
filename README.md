# ServiceDunia Web Platform

Production-ready web platform for ServiceDunia (laptop, desktop, and CCTV repair), built with Node.js/Express backend and Next.js frontend.

## Project Structure

- `backend` - Express API, MongoDB models, auth, admin/public routes.
- `frontend` - Next.js App Router website and admin UI.
- `nginx` - Reverse proxy configuration.

## Tech Stack

### Frontend
- Next.js `16.1.6`
- React `19.2.3`
- Tailwind CSS `v4`
- TypeScript

### Backend
- Node.js
- Express `4.x`
- MongoDB + Mongoose
- JWT + bcryptjs
- Multer + Cloudinary
- Zod validation

## Local Development

### Prerequisites
- Node.js 18+
- MongoDB local instance or MongoDB Atlas

### Backend
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Backend default URL: `http://localhost:5000/api`

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Set `NEXT_PUBLIC_API_URL=http://localhost:5000/api` in `frontend/.env.local`.
For on-demand SEO/sitemap cache revalidation, configure the same server-side `REVALIDATION_SECRET` in both `backend/.env` and `frontend/.env.local`, and set `FRONTEND_REVALIDATE_URL` in `backend/.env` (e.g. `https://www.servicedunia.com/api/revalidate` in production). Never expose `REVALIDATION_SECRET` as a `NEXT_PUBLIC_*` variable.

Frontend default URL: `http://localhost:3000`
Admin login URL: `http://localhost:3000/admin/login`

## Production (PM2 + Nginx)

1. Build frontend:
```bash
cd frontend
npm run build
```

2. Start backend with PM2:
```bash
cd ../backend
pm2 start server.js --name servicedunia-api
```

3. Start frontend with PM2:
```bash
cd ../frontend
pm2 start npm --name servicedunia-web -- start
```

4. Apply `nginx/nginx.conf` to your server, then reload nginx:
```bash
sudo nginx -t
sudo systemctl reload nginx
```
