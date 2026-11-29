# KENXIT STORE
React + Vite + Supabase , dideploy sebagai **Cloudflare Worker + Static Assets** (SPA fallback, Worker API `/api/order`).
Alasan: satu target deployment (Workers), SPA ditangani `not_found_handling`, endpoint sensitif (pesanan) berjalan di Worker dengan service role.

## 1. Database
Supabase → SQL Editor → jalankan `migrations/schema.sql`. Daftar akun lewat situs, lalu jadikan admin:
`update profiles set role='admin' where email='emailanda@gmail.com';`

## 2. Supabase Auth
- Authentication → URL Configuration: **Site URL** `https://kenxit.my.id`; Redirect URLs: `https://kenxit.my.id/**`, `http://localhost:5173/**`.
- **Turnstile**: dash.cloudflare.com → Turnstile → buat widget (domain kenxit.my.id, localhost). Site Key → `VITE_TURNSTILE_SITE_KEY`. Secret Key → Supabase → Authentication → Attack Protection → CAPTCHA (provider Turnstile). Secret tidak pernah masuk kode.
- **Google**: Google Cloud Console → OAuth Client (Web). Authorized redirect URI: `https://<project>.supabase.co/auth/v1/callback`. Client ID & Secret → Supabase → Authentication → Providers → Google.

## 3. Lokal
```
npm install
cp .env.example .env        # isi 3 nilai
cp .dev.vars.example .dev.vars   # isi SUPABASE_SERVICE_ROLE_KEY
npm run dev                 # UI saja (pesanan butuh Worker)
npm run preview             # build + wrangler dev (UI + /api/order)
```
Edit `wrangler.jsonc` → `vars.SUPABASE_URL` dan `SUPABASE_ANON_KEY` (publik).

## 4. Deploy
Manual: `npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY` lalu `npm run deploy`.
GitHub: push repo → Cloudflare Dashboard → Workers & Pages → Create → Import repository. Branch produksi `main`; Build command `npm run build`; Deploy command `npx wrangler deploy`. Build variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_TURNSTILE_SITE_KEY`. Secret `SUPABASE_SERVICE_ROLE_KEY` di Settings → Variables and Secrets.

## 5. Custom domain
Tambahkan domain ke Cloudflare (nameserver). Worker → Settings → Domains & Routes → Add Custom Domain `kenxit.my.id`. SSL/TLS: Full (strict). Setelah aktif, perbarui Site URL Supabase dan URL di `index.html`, `public/robots.txt`, `public/sitemap.xml`.

## Troubleshooting
- Signup gagal "captcha": Secret Turnstile belum diisi di Supabase / domain belum diizinkan.
- Pesanan 401/500: cek secret service role & `vars` di wrangler.
- Refresh 404: pastikan `assets.not_found_handling` = `single-page-application`.
- Admin ditolak: kolom `role` belum `admin`.
