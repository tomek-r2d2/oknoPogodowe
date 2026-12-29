# Okno Pogodowe

Responsywna aplikacja webowa skupiona na planowaniu trekkingu na podstawie prognozy pogody. **Babia Góra to wyłącznie przykładowa lokalizacja — nie jedyny obsługiwany cel.** Wpisz dowolny szczyt lub miejscowość albo zostaw cel pusty, a aplikacja sama wybierze najlepszy punkt pogodowy w pobliżu miejsca startowego. Rower jest dostępny w wersji beta. Aplikacja działa jako statyczna strona — nie potrzebuje serwera aplikacyjnego ani płatnego klucza API.

## Uruchomienie lokalne

Uruchom prosty serwer HTTP z katalogu projektu (moduły JavaScript nie działają bezpośrednio z `file://`):

```powershell
py -m http.server 8000
```

Otwórz `http://localhost:8000`.

Przełącznik w prawym górnym rogu zmienia motyw jasny/ciemny. Wybór jest zapamiętywany w przeglądarce.

## Struktura aplikacji

- `app.js` — obsługa formularza i koordynacja wyszukiwania oraz widoków.
- `js/` — konfiguracja, komunikacja z API, lokalizacje, punktacja prognozy, mapa, motyw i komponenty UI.
- `styles.css` — główny arkusz importujący tematyczne pliki z `styles/`.
- `index.html` — statyczny punkt wejścia; aplikacja korzysta z natywnych modułów ES i nie wymaga procesu budowania.

## Publikacja

Instrukcja darmowego wdrożenia na GitHub Pages lub Cloudflare Pages znajduje się w [DEPLOY.md](DEPLOY.md).

## Źródła i ograniczenia

- **Prognoza:** [Open-Meteo](https://open-meteo.com/) — bez klucza API; wyniki i horyzont prognozy zależą od dostępności serwisu.
- **Wyszukiwanie lokalizacji:** Open-Meteo Geocoding API.
- **Lista celu:** 49 podpowiedzi obejmuje pasma wymienione w zestawieniu [gór i pasm górskich w Polsce](https://pl.wikipedia.org/wiki/G%C3%B3ry_w_Polsce), w tym pasma Gór Świętokrzyskich, oraz kilka dodatkowych nazw regionalnych. Tam, gdzie jest to dostępne, podpowiedź wskazuje szczyt i wysokość; niektóre punkty są nienazwane albo zależą od przyjętej regionalizacji. Wpisanie „Bes” zawęża wyniki do Beskidów, a wyszukiwanie ignoruje wielkość liter i polskie znaki. Można też wpisać własny cel.
- **Mapa:** kafelki OpenStreetMap renderowane przez Leaflet.
- **Czas przejazdu:** demonstracyjny publiczny serwer OSRM. To usługa współdzielona bez gwarantowanego SLA; czas nie uwzględnia bieżącego ruchu i nie jest nawigacją.
- **Wykres pogodowy:** godzinowe zachmurzenie, temperatura, ilość i rodzaj opadów, wiatr oraz porywy. Mgła i burze są wskazywane na podstawie kodów pogody, a widoczność podawana w kilometrach. Wykres zawiera też link do prognozy w [Open-Meteo](https://open-meteo.com/).
- **Porównanie dni:** osobne kolumny pokazują zakres temperatury, sumę opadu z prawdopodobieństwem i typem, maksymalny wiatr z porywami oraz zachmurzenie i orientacyjny potencjał widoków w sugerowanym oknie aktywności. Nie jest to podsumowanie całej doby.
- **Orientacyjny plan:** pokazuje wyjazd z wybranego miejsca do celu i szacowany powrót. Czas OSRM nie uwzględnia ruchu, a współrzędne celu nie muszą odpowiadać parkingowi ani wejściu na szlak.
- **Trekking:** główna aktywność aplikacji. Cel jest opcjonalny: gdy pozostawisz go pustym, aplikacja wyszuka do ośmiu nazwanych szczytów, wzgórz, schronisk i punktów widokowych w promieniu 25 km od miejsca startowego. Porównuje prognozę, dojazd i długość dnia, a następnie pokazuje wybrane miejsce, mapę oraz dostępną wysokość i pasmo.
- **Limit czasu:** podaj maksymalny czas całego wyjazdu. Aplikacja odejmuje szacowany dojazd samochodem w obie strony i szuka najlepszego okna dziennego; trekking planuje maksymalnie na 6 godzin, a krócej, jeśli dojazd lub limit czasu zostawiają mniej czasu. Czasy dojazdu pochodzą z publicznego OSRM i nie uwzględniają bieżącego ruchu.
- **Rower (beta):** typ roweru i dystans służą do przybliżenia czasu przejazdu i porównania pogody w godzinach jazdy. Średnie prędkości są orientacyjne, a aplikacja nie wyznacza ani nie sprawdza trasy rowerowej.
- **Kamery i komunikaty:** odnośniki do wyszukiwania kamer oraz do GOPR i Babiogórskiego Parku Narodowego. Aplikacja nie pobiera obrazu z kamer ani aktualnego stopnia zagrożenia lawinowego.
- **Obsługa innych celów:** prognoza godzinowa, punktacja warunków, porównanie dni i mapa są aktualizowane dla wyszukanej lokalizacji. Dostępność i trafność nazwy zależą od geokodera.
- **Miejsca i szlaki:** wyszukiwanie nazwanych miejsc, pobliskich relacji szlaków i pasm korzysta z publicznego OpenStreetMap Overpass API. Dane o wysokości, paśmie lub szlaku mogą być niekompletne. Długość relacji OSM opisuje całą zmapowaną relację i nie oznacza długości zaplanowanej wycieczki ani czasu podejścia. Mapa pokazuje dojazd samochodem i znalezioną relację, jeśli są dostępne; aplikacja nie wyznacza kompletnej pieszej trasy.

Punktacja warunków jest uproszczoną podpowiedzią obliczaną z zachmurzenia, prawdopodobieństwa opadu, wiatru i temperatury odczuwalnej. Nie jest prognozą bezpieczeństwa ani gwarancją widoków. Przed wyjściem sprawdź aktualne komunikaty służb, pełną prognozę, czas zachodu słońca i warunki na szlaku.
