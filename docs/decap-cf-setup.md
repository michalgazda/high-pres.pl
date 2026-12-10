# Decap CMS — logowanie (GitHub OAuth)

Panel: `https://high-pres.pl/admin/`

## Jak to jest poskładane

- CMS to statyczne pliki w `public/admin/` (`index.html`, `decap-cms.js`, `config.yml`), wydawane razem ze stroną.
- `config.yml` → backend `github`, repo `michalgazda/high-pres.pl`, `base_url` wskazuje na **wspólny**
  worker OAuth: `https://annamatejska-decap-oauth.michalgazda.workers.dev` (konto prywatne
  `michalgazda.workers.dev`, ten sam co przy annamatejska.pl i tydzienmalzenstwa.pl).
- Worker wymienia `code` na token GitHuba i przekazuje go do panelu przez `postMessage`,
  ale **tylko do originów z listy `ALLOWED_ORIGINS`**. Origin panelu to samo
  `https://high-pres.pl` (bez ścieżki `/admin/`).

## Lista originów (worker wspólny)

Żyje w `~/annamatejska.pl/oauth-bridge/wrangler.toml`:

```toml
ALLOWED_ORIGINS = "https://annamatejska.pl,https://high-pres.pl,https://www.high-pres.pl,https://michalgazda.github.io,http://127.0.0.1:8890"
```

Po edycji deploy (działa od razu dla wszystkich stron korzystających z workera):

```bash
cd ~/annamatejska.pl/oauth-bridge
npx wrangler login --device --browser=false   # gdy sesja wygasła
npx wrangler deploy
```

## Weryfikacja workera

```bash
# 302 na GitHuba = worker żyje i ma sekrety; 503 = brak GITHUB_CLIENT_ID/SECRET; 404 = nie wdrożony
curl -s -o /dev/null -w '%{http_code} -> %{redirect_url}\n' \
  https://annamatejska-decap-oauth.michalgazda.workers.dev/auth

# lista dozwolonych originów jest wbudowana w stronę błędu /callback
curl -s "https://annamatejska-decap-oauth.michalgazda.workers.dev/callback?state=x" | grep -o 'https://[^"]*'
```

## Logowanie

1. `https://high-pres.pl/admin/` → **Login with GitHub**.
2. Konto musi mieć **Write** w `michalgazda/high-pres.pl`.

## Własny worker (opcjonalnie, izolacja)

W repo jest też `oauth-bridge/` z nazwą `highpres-decap-oauth` (dziś nieużywany i nie wdrożony —
`/auth` zwraca 404). Aby go użyć: nowa GitHub OAuth App z callbackiem
`https://highpres-decap-oauth.michalgazda.workers.dev/callback`, `wrangler deploy`,
`wrangler secret put GITHUB_CLIENT_ID` i `GITHUB_CLIENT_SECRET`, potem `base_url`
w `public/admin/config.yml` na ten adres.

## Lokalnie

```bash
cd ~/high-pres.pl
npm run preview
```

Panel: http://127.0.0.1:8932/admin/ (ten origin musi być w `ALLOWED_ORIGINS` workera)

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

Publikacja: `publish_mode: editorial_workflow` — zapis tworzy PR/draft, potem publikacja.
