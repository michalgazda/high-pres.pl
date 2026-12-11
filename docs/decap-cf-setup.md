# Decap CMS — logowanie (GitHub OAuth)

Panel: `https://high-pres.pl/admin/`

## Jak to jest poskładane

- CMS to statyczne pliki w `public/admin/` (`index.html`, `decap-cms.js`, `config.yml`), wydawane razem ze stroną.
- `config.yml` → backend `github`, repo `michalgazda/high-pres.pl`,
  `base_url: https://highpres-decap-oauth.michalgazda.workers.dev` — **własny worker** tej strony
  (nie dzielony z annamatejska.pl / tydzienmalzenstwa.pl).
- Worker wymienia `code` na token GitHuba i przekazuje go do panelu przez `postMessage`, ale **tylko
  do originów z listy `ALLOWED_ORIGINS`**. Origin panelu to samo `https://high-pres.pl`
  (bez ścieżki `/admin/`).

## Worker — konfiguracja

`oauth-bridge/wrangler.toml`:

```toml
name = "highpres-decap-oauth"
main = "src/worker.js"
compatibility_date = "2026-01-01"
[vars]
ALLOWED_ORIGINS = "https://high-pres.pl,https://www.high-pres.pl,https://michalgazda.github.io,http://127.0.0.1:8932"
```

`src/worker.js` ma trasy `/auth` (302 na GitHuba) i `/callback` (wymiana kodu na token,
`state` w cookie, `postMessage` do dozwolonych originów).

## Jednorazowa konfiguracja

1. **GitHub OAuth App** — https://github.com/settings/developers → New OAuth App:
   - Homepage URL: `https://highpres-decap-oauth.michalgazda.workers.dev`
   - Authorization callback URL: `https://highpres-decap-oauth.michalgazda.workers.dev/callback`
2. **Deploy workera** (konto prywatne `michalgazda.workers.dev`):

```bash
cd ~/high-pres.pl/oauth-bridge
npx wrangler login                      # otwiera przeglądarkę z ekranem zgody
npx wrangler deploy
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
```

3. **Weryfikacja:**

```bash
# 302 -> github.com/login/oauth/authorize = OK; 503 = brak sekretów; 404 = worker nie wdrożony
curl -s -o /dev/null -w '%{http_code} -> %{redirect_url}\n' \
  https://highpres-decap-oauth.michalgazda.workers.dev/auth

# dozwolone originy są wbudowane w stronę błędu /callback
curl -s "https://highpres-decap-oauth.michalgazda.workers.dev/callback?state=x" | grep -o 'https://[^"]*'
```

## Logowanie

1. `https://high-pres.pl/admin/` → **Login with GitHub**.
2. Konto musi mieć **Write** w `michalgazda/high-pres.pl`.

## Lokalnie

```bash
cd ~/high-pres.pl
npm run preview                     # http://127.0.0.1:8932
```

Panel: http://127.0.0.1:8932/admin/ — ten origin jest w `ALLOWED_ORIGINS`.

## Zawartość panelu

Kolekcje w `public/admin/config.yml` — wszystko z `src/data/*.json`:

| Kolekcja | Plik |
|---|---|
| Dane firmy | `src/data/site.json` |
| Strona główna | `src/data/homepage.json` |
| Technologia | `src/data/technologia.json` |
| Usługi | `src/data/uslugi.json` |
| Wyceny | `src/data/wyceny.json` |
| Kontakt | `src/data/kontakt.json` |

Kolekcja **„Ogłoszenie (popup)"** → `src/data/ogloszenie.json`: włącza na stronie głównej
półprzezroczysty popup (np. przerwa świąteczna). Pola: `aktywne`, `tytul`, `tresc`,
opcjonalny przycisk (`przyciskTekst` + `przyciskLink`), `autoZamknijSekundy` (0 = nie znika sam),
`moznaZamknac`, `pokazNaStronieGlownej`, `pokazRazNaSesje`.

Formularz kontaktowy ma osobną konfigurację: `src/data/form.json` (klucz Web3Forms, captcha).
Publikacja: `publish_mode: editorial_workflow` — zapis tworzy draft, publikacja = commit → deploy Pages.
