const mountainDestinations = [
  { group: "Karpaty", range: "Tatry", peak: "Rysy", searchName: "Rysy", elevation: 2500 },
  { group: "Karpaty", range: "Tatry Zachodnie", peak: "Starorobociański Wierch", searchName: "Starorobociański Wierch", elevation: 2176 },
  { group: "Karpaty", range: "Pieniny", peak: "Wysoka (Wysokie Skałki)", searchName: "Wysoka Pieniny", elevation: 1050 },
  { group: "Karpaty", range: "Beskid Śląski", peak: "Skrzyczne", searchName: "Skrzyczne", elevation: 1257 },
  { group: "Karpaty", range: "Beskid Mały", peak: "Czupel", searchName: "Czupel Beskid Mały", elevation: 930 },
  { group: "Karpaty", range: "Beskid Makowski", peak: "Lubomir", searchName: "Lubomir", elevation: 904 },
  { group: "Karpaty", range: "Beskid Żywiecki", peak: "Babia Góra", searchName: "Babia Góra", elevation: 1725 },
  { group: "Karpaty", range: "Beskid Wyspowy", peak: "Mogielica", searchName: "Mogielica", elevation: 1171 },
  { group: "Karpaty", range: "Gorce", peak: "Turbacz", searchName: "Turbacz", elevation: 1310 },
  { group: "Karpaty", range: "Beskid Sądecki", peak: "Radziejowa", searchName: "Radziejowa", elevation: 1266 },
  { group: "Karpaty", range: "Beskid Niski", peak: "Lackowa", searchName: "Lackowa", elevation: 997 },
  { group: "Karpaty", range: "Bieszczady", peak: "Tarnica", searchName: "Tarnica", elevation: 1346 },
  { group: "Karpaty", range: "Góry Sanocko-Turczańskie", peak: "Jaworniki", searchName: "Jaworniki góra", elevation: 909 },
  { group: "Sudety", range: "Karkonosze", peak: "Śnieżka", searchName: "Śnieżka", elevation: 1603 },
  { group: "Sudety", range: "Góry Izerskie", peak: "Wysoka Kopa", searchName: "Wysoka Kopa", elevation: 1126 },
  { group: "Sudety", range: "Góry Kaczawskie", peak: "Okole", searchName: "Okole góra", elevation: 725 },
  { group: "Sudety", range: "Rudawy Janowickie", peak: "Ostra Mała (Skalnik)", searchName: "Ostra Mała Rudawy Janowickie", elevation: 945 },
  { group: "Sudety", range: "Góry Wałbrzyskie", peak: "Borowa", searchName: "Borowa góra Wałbrzych", elevation: 853 },
  { group: "Sudety", range: "Góry Kamienne", peak: "Waligóra", searchName: "Waligóra", elevation: 936 },
  { group: "Sudety", range: "Góry Sowie", peak: "Wielka Sowa", searchName: "Wielka Sowa", elevation: 1015 },
  { group: "Sudety", range: "Góry Bardzkie", peak: "Szeroka Góra", searchName: "Szeroka Góra Góry Bardzkie", elevation: 766 },
  { group: "Sudety", range: "Góry Stołowe", peak: "Szczeliniec Wielki", searchName: "Szczeliniec Wielki", elevation: 919 },
  { group: "Sudety", range: "Góry Bystrzyckie", peak: "Jagodna", searchName: "Jagodna", elevation: 977, note: "popularny szczyt znakowany; najwyższy punkt pasma jest bezimienny" },
  { group: "Sudety", range: "Góry Orlickie", peak: "Orlica", searchName: "Orlica", elevation: 1084 },
  { group: "Sudety", range: "Masyw Śnieżnika", peak: "Śnieżnik", searchName: "Śnieżnik góra", elevation: 1425 },
  { group: "Sudety", range: "Góry Bialskie", peak: "Rudawiec", searchName: "Rudawiec", elevation: 1112 },
  { group: "Sudety", range: "Góry Złote", peak: "Postawna", searchName: "Postawna góra", elevation: 1117 },
  { group: "Sudety", range: "Góry Opawskie", peak: "Biskupia Kopa", searchName: "Biskupia Kopa", elevation: 890 },
  { group: "Sudety", range: "Masyw Ślęży", peak: "Ślęża", searchName: "Ślęża", elevation: 718 },
  { group: "Góry Świętokrzyskie", range: "Góry Świętokrzyskie", peak: "Łysica (Agata)", searchName: "Łysica", elevation: 614 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Klonowskie", peak: "Bukowa Góra", searchName: "Bukowa Góra Pasmo Klonowskie", elevation: 484 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Bostowskie", peak: "Najwyższy punkt (nienazwany)", searchName: "Pasmo Bostowskie", elevation: 351, note: "najwyższy punkt pasma nie ma utrwalonej nazwy" },
  { group: "Góry Świętokrzyskie", range: "Pasmo Oblęgorskie", peak: "Siniewska Góra", searchName: "Siniewska Góra", elevation: 449 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Masłowskie", peak: "Klonówka", searchName: "Klonówka Góry Świętokrzyskie", elevation: 473 },
  { group: "Góry Świętokrzyskie", range: "Łysogóry", peak: "Łysica (Agata)", searchName: "Łysica", elevation: 614 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Jeleniowskie", peak: "Szczytniak", searchName: "Szczytniak", elevation: 554 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Zgórskie", peak: "Patrol", searchName: "Patrol Góry Świętokrzyskie", elevation: 388 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Posłowickie", peak: "Biesak", searchName: "Biesak Kielce", elevation: 381 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Dymińskie", peak: "Telegraf", searchName: "Telegraf Kielce", elevation: 408 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Brzechowskie", peak: "Sikorza", searchName: "Sikorza Góry Świętokrzyskie", elevation: 361 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Orłowińskie", peak: "Kieł", searchName: "Kieł Góry Świętokrzyskie", elevation: 452 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Iwaniskie", peak: "Łazy", searchName: "Łazy Pasmo Iwaniskie", elevation: 337 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Wygiełzowskie", peak: "Najwyższy punkt (nienazwany)", searchName: "Pasmo Wygiełzowskie", elevation: 385 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Chęcińskie", peak: "Góra Zamkowa", searchName: "Góra Zamkowa Chęciny", elevation: 361 },
  { group: "Góry Świętokrzyskie", range: "Grzbiet Bolechowicki", peak: "Berberysówka", searchName: "Berberysówka", aliases: ["Pasmo Bolechowickie"], note: "jedno z głównych wzniesień; brak wysokości w źródle" },
  { group: "Góry Świętokrzyskie", range: "Pasmo Daleszyckie", peak: "Otrocz", searchName: "Otrocz Góry Świętokrzyskie", elevation: 372 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Cisowskie", peak: "Włochy", searchName: "Włochy Góry Świętokrzyskie", elevation: 427 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Ociesęckie", peak: "Jaźwina", searchName: "Jaźwina Góry Świętokrzyskie", elevation: 361 },
  { group: "Góry Świętokrzyskie", range: "Pasmo Kadzielniańskie", peak: "Karczówka", searchName: "Karczówka Kielce", elevation: 341 }
];

export function findMountainSuggestions(query) {
  const search = normalize(query);
  if (!search) return mountainDestinations;

  return mountainDestinations.filter(destination =>
    normalize(destination.group).includes(search)
    || normalize(destination.range).includes(search)
    || normalize(destination.peak).includes(search)
    || normalize(destination.searchName).includes(search)
    || (destination.aliases || []).some(alias => normalize(alias).includes(search))
  );
}

export function findMountainDestination(query) {
  const search = normalize(query);
  if (!search) return null;

  return mountainDestinations.find(destination =>
    [destination.range, destination.peak, destination.searchName]
      .some(value => normalize(value) === search)
    || (destination.aliases || []).some(alias => normalize(alias) === search)
  ) || null;
}

function normalize(value) {
  return value
    .replace(/[łŁ]/g, "l")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pl-PL")
    .trim();
}
