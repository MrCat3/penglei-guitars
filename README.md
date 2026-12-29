# Peter Guitar

Preview site for Peng Lei (彭磊), an independent maker of handmade steel-string acoustic guitars. The visitor chooses one language at a time. English is the default. The header control is labeled EN and CH. The choice is stored in `localStorage` (`plg-lang`) and applies on every page. A URL can set it with `?lang=en` or `?lang=ch`.

Static site, built with Vite, with a Cloudflare Pages Function at `/api/inquire`. There is no cart, no account, and no dealer list. The inquiry form posts to that function, which sends the letter to `yuchsh1988@163.com`.

The layout follows a centered logo, a navigation row, and a photo grid. Photographs are stored by body shape under `public/images/bodies/{om,d,00}/` and by position under `public/images/details/`. Labeling rules live in `docs/photo-labeling-rules.md`.

## Preview locally

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:43123](http://127.0.0.1:43123).

A production build, served locally:

```bash
npm run build
npm run preview
```

`vite preview` uses the same port, `43123`. Stop the dev server first if it is still running.

## Pages

| Path | Page |
| --- | --- |
| `/` | Home / 首页 |
| `/models.html` | Models / 琴型 |
| `/instruments.html` | Redirects to `/models.html` |
| `/about.html` | About / 关于 |
| `/inquire.html` | Inquire / 询价 |

## Key copy

Hero

- Steel-string acoustic guitars, handmade by Peng Lei
- 传统美式风格，彭磊精工手作

Brand

- Peter Guitar
- Peter Guitar

Navigation

- Home 首页
- Models 琴型
- About 关于
- Inquire 询价

Footer

- Independent luthier. Handmade in small numbers.
- 独立制琴。小批量手工。
- inquire@peterguitar.com

Buttons on the homepage

- View Models / 查看琴型
- Inquire / 询价

## Contact address

`inquire@peterguitar.com` is the contact address shown on the site. Mail sent there is intended to be forwarded later by Cloudflare Email Routing.

The inquire form requires the visitor's email. Send / 发送 posts the fields to `/api/inquire`. The Pages Function sends from `noreply@peterguitar.com` to `yuchsh1988@163.com`, with Reply-To set to the visitor. Later conversation happens by email.

Cloudflare Pages Functions cannot use a `send_email` binding. Sending uses the Email Sending REST API. On the Pages project that serves `peterguitar.com` (`penglei-guitars`), set:

- `CLOUDFLARE_ACCOUNT_ID` as a plain variable
- `CLOUDFLARE_EMAIL_TOKEN` as a secret, with Email Sending Write on that account

Do not put the token in the frontend or in git. After adding the variables, redeploy. If the account is on the Workers Free plan, also add and verify `yuchsh1988@163.com` under Email Service destination addresses.

## Photographs

The homepage grid shows a mixed set of OM, D, and 00 photographs. The Models cards show `02-om-front.jpg`, `02-d-front.jpg`, and `01-00-front.jpg`. Old `/instruments.html` and `/available.html` URLs redirect through `public/_redirects`.
