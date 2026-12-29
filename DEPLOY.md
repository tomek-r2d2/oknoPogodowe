# Publikacja Okna Pogodowego

Okno Pogodowe jest statyczną stroną. Nie wymaga kompilacji, serwera aplikacyjnego ani klucza API. Do publikacji należy przesłać cały katalog repozytorium, zachowując `index.html`, `about.html`, `app.js`, `js/` i `styles/`.

## 1. Przygotuj repozytorium na GitHubie

Utwórz repozytorium na GitHubie, a następnie dodaj je jako zdalne repozytorium i wypchnij gałąź `main`:

```powershell
git remote add origin https://github.com/TWOJ_LOGIN/oknoPogodowe.git
git push -u origin main
```

Jeśli zdalne repozytorium jest już skonfigurowane, pomiń `git remote add origin`.

## 2. Wybierz bezpłatny hosting

### GitHub Pages

1. Otwórz repozytorium na GitHubie i przejdź do **Settings → Pages**.
2. W sekcji budowania i wdrażania wybierz **Deploy from a branch**.
3. Wybierz gałąź `main` i katalog `/(root)`, a następnie kliknij **Save**.
4. Po zakończeniu wdrożenia adres strony pojawi się w sekcji Pages. Strona główna będzie pod tym adresem, a strona autora pod `/about.html`.

### Cloudflare Pages

1. W panelu Cloudflare Pages wybierz utworzenie projektu i połącz konto GitHub.
2. Wybierz repozytorium `oknoPogodowe` i gałąź `main`.
3. Ustaw **No framework**. Pozostaw komendę budowania pustą i ustaw katalog wyjściowy na `.` (katalog główny repozytorium).
4. Zapisz ustawienia i rozpocznij wdrożenie. Cloudflare poda adres strony w domenie `pages.dev`; strona autora będzie dostępna pod `/about.html`.

## 3. Publikuj kolejne zmiany

Po każdej zmianie wypchnij nowy commit:

```powershell
git add .
git commit -m "Describe the change"
git push
```

GitHub Pages i Cloudflare Pages automatycznie opublikują nową wersję po aktualizacji gałęzi `main`.

## Sprawdzenie przed publikacją

Możesz lokalnie uruchomić stronę z katalogu repozytorium:

```powershell
py -m http.server 8000
```

Otwórz `http://localhost:8000` i sprawdź stronę główną oraz `http://localhost:8000/about.html`. Aplikacja korzysta z publicznych usług pogodowych, geokodowania, map i tras; ich dostępność zależy od dostawców.
