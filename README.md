# Okno Pogodowe

Responsywna aplikacja webowa pomagająca wybrać dzień na górską wycieczkę. Projekt startuje od przykładowego wypadu na Babią Górę i działa jako statyczna strona — nie potrzebuje serwera aplikacyjnego ani płatnego klucza API.

## Uruchomienie lokalne

Najprościej otworzyć `index.html` w przeglądarce. Jeżeli przeglądarka ogranicza zapytania API dla plików lokalnych, uruchom prosty serwer HTTP z katalogu projektu:

```powershell
py -m http.server 8000
```

Otwórz `http://localhost:8000`.

## Darmowe wdrożenie

### GitHub Pages

1. Utwórz publiczne repozytorium na GitHubie i wypchnij do niego zawartość tego repozytorium.
2. W ustawieniach repozytorium otwórz **Pages**.
3. Jako źródło wybierz **Deploy from a branch**, gałąź `main` i katalog `/(root)`, następnie zapisz.
4. Po zakończeniu publikacji aplikacja będzie dostępna pod adresem pokazanym w ustawieniach Pages.

### Cloudflare Pages

1. Zaimportuj repozytorium z GitHub w panelu Cloudflare Pages.
2. Wybierz **No framework** / statyczny HTML, pozostaw pole komendy budowania puste oraz ustaw katalog wyjściowy na `/`.
3. Zapisz i wdroż. Domena `pages.dev` jest dostępna bezpłatnie.

## Źródła i ograniczenia

- **Prognoza:** [Open-Meteo](https://open-meteo.com/) — bez klucza API; wyniki i horyzont prognozy zależą od dostępności serwisu.
- **Wyszukiwanie lokalizacji:** Open-Meteo Geocoding API.
- **Mapa:** kafelki OpenStreetMap renderowane przez Leaflet.
- **Czas przejazdu:** demonstracyjny publiczny serwer OSRM. To usługa współdzielona bez gwarantowanego SLA; czas nie uwzględnia bieżącego ruchu i nie jest nawigacją.
- **Kamery i komunikaty:** odnośniki do wyszukiwania kamer oraz do GOPR i Babiogórskiego Parku Narodowego. Aplikacja nie pobiera obrazu z kamer ani aktualnego stopnia zagrożenia lawinowego.
- **Trasa:** szczegółowe punkty i orientacyjny plan pieszy dotyczą przykładu na Babią Górę. Dla innych lokalizacji aplikacja pokazuje prognozę punktową i mapę, ale nie wyznacza szlaku.

Punktacja warunków jest uproszczoną podpowiedzią obliczaną z zachmurzenia, prawdopodobieństwa opadu, wiatru i temperatury odczuwalnej. Nie jest prognozą bezpieczeństwa ani gwarancją widoków. Przed wyjściem sprawdź aktualne komunikaty służb, pogodę, czas zachodu słońca i warunki na szlaku.
