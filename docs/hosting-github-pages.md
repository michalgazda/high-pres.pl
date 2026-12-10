# Hosting: GitHub Pages + własna domena (high-pres.pl, mach24.pl)

Stan docelowy: strona (Astro, statyczna) jest na GitHub Pages, domeny obsługiwane przez DNS OVH.
Poczta zostaje na OVH (MX bez zmian). Stary hosting (seohost) nie jest już potrzebny.

## Co robi CI

`.github/workflows/deploy-pages.yml` — przy każdym pushu na `main`:
`npm ci` → `npm run build` (base `/`) → `npm run validate` → deploy na Pages.
`public/CNAME` ustawia domenę `high-pres.pl` dla Pages.

## Rekordy DNS (panel OVH → Domeny → Strefa DNS → high-pres.pl)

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
