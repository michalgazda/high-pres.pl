# Hosting: GitHub Pages + własna domena (high-pres.pl, mach24.pl)

Stan docelowy: strona (Astro, statyczna) jest na GitHub Pages, domeny obsługiwane przez DNS OVH.
Poczta zostaje na OVH (MX bez zmian). Stary hosting (seohost) nie jest już potrzebny.

## Co robi CI

`.github/workflows/deploy-pages.yml` — przy każdym pushu na `main`:
`npm ci` → `npm run build` (base `/`) → `npm run validate` → deploy na Pages.
`public/CNAME` ustawia domenę `high-pres.pl` dla Pages.

## Wariant A: Cloudflare (przypięcie domeny w panelu seohost)

Domena zostaje zarejestrowana w OVH, ale serwery nazw przełączamy na Cloudflare.
W panelu seohost: Domeny → high-pres.pl → **Cloudflare / DNS** (seohost ma integrację)
lub ręcznie w Cloudflare: „Add site” → przepisać rekordy → zmienić NS w OVH na
`xxx.ns.cloudflare.com` / `yyy.ns.cloudflare.com`.

Rekordy w strefie Cloudflare (`high-pres.pl`):

| Typ | Nazwa | Wartość | Proxy |
| --- | --- | --- | --- |
| A | @ | 185.199.108.153 | DNS only (szara chmurka) |
| A | @ | 185.199.109.153 | DNS only |
| A | @ | 185.199.110.153 | DNS only |
| A | @ | 185.199.111.153 | DNS only |
| CNAME | www | michalgazda.github.io | DNS only |
| MX | @ | mx1..mx3.mail.ovh.net (priorytety 1/5/100) | — (poczta zostaje na OVH) |
| TXT | @ | `v=spf1 include:mx.ovh.com ~all` | — |
| TXT | @ | `google-site-verification=...` | — |

Proxy zostawiamy **wyłączone** (DNS only) — GitHub Pages sam wystawi certyfikat Let's Encrypt.
Po włączeniu proxy trzeba by ustawić SSL/TLS na Full i liczyć się z pętlą przekierowań.

**mach24.pl (przekierowanie 301):** dodać strefę `mach24.pl` w Cloudflare, rekord
`A @ 192.0.2.1` (placeholder) z proxy **włączonym**, potem Rules → **Redirect Rules**:

- If hostname in (`mach24.pl`, `www.mach24.pl`) → Dynamic redirect 301 → `https://high-pres.pl/`
  (zachowując ścieżkę: `concat("https://high-pres.pl", http.request.uri.path)`).

## Wariant B: docelowo OVH (po przepięciu)

Później wystarczy przepisać te same rekordy do strefy OVH i przełączyć NS z powrotem na
`dns100.ovh.net` / `dns200.ovh.net`. Cloudflare wtedy wypada z obiegu — mach24.pl robimy
wtedy przez OVH „Redirection” (301).

## Rekordy DNS OVH (wariant docelowy)

| Typ | Nazwa | Wartość | TTL |
| --- | --- | --- | --- |
| A | @ (high-pres.pl) | 185.199.108.153 | 300 |
| A | @ | 185.199.109.153 | 300 |
| A | @ | 185.199.110.153 | 300 |
| A | @ | 185.199.111.153 | 300 |
| AAAA | @ | 2606:50c0:8000::153 | 300 |
| AAAA | @ | 2606:50c0:8001::153 | 300 |
| AAAA | @ | 2606:50c0:8002::153 | 300 |
| AAAA | @ | 2606:50c0:8003::153 | 300 |
| CNAME | www | michalgazda.github.io. | 300 |

Usunąć wszystkie stare rekordy A/AAAA/CNAME wskazujące na `91.236.131.46` (seohost).
**Nie ruszać** MX (`mx1..mx3.mail.ovh.net`) ani TXT (`v=spf1 include:mx.ovh.com ~all`, google-site-verification).

W OVH: Domeny → high-pres.pl → „Serwery DNS” → przełączyć na **serwery DNS OVH** (dns100.ovh.net / dns200.ovh.net),
a potem wpisać rekordy w strefie DNS.

## mach24.pl — przekierowanie 301 na high-pres.pl

W panelu OVH: Domeny → mach24.pl → **Redirection** (darmowa) →
`mach24.pl` oraz `www.mach24.pl` → `https://high-pres.pl/` (typ „redirect 301”, widoczny).
Wtedy mach24.pl nie potrzebuje własnego hostingu ani repozytorium.

## Po przełączeniu DNS

1. `curl -I https://high-pres.pl/` → 200 z nagłówkiem `server: GitHub.com`.
2. GitHub → Settings → Pages → „Enforce HTTPS” (certyfikat Let's Encrypt wystawia się sam, 5–20 min po poprawnym DNS).
3. Sprawdzić `https://high-pres.pl/sitemap.xml` i wrzucić domenę w Google Search Console (weryfikacja przez TXT — już jest).

## Formularz kontaktowy

`src/data/form.json` — konfiguracja formularza (`accessKey`, `recipient`, `captcha`).
Klucz Web3Forms tworzy się na https://web3forms.com (adres odbiorcy: biuro@high-pres.pl) —
przychodzi mailem razem z access key. Po wklejeniu klucza w `accessKey` formularz wysyła maile bezpośrednio;
`data-has-key` na formularzu przełącza się na `yes` i znika fallback na klienta poczty.

Bez klucza formularz **nadal działa**: składa gotową wiadomość i otwiera program pocztowy użytkownika (mailto).
