const THEME_STORAGE_KEY = "okno-pogodowe-theme";

export function initThemeToggle() {
  const toggle = document.querySelector("#theme-toggle");
  const icon = document.querySelector("#theme-icon");
  const label = document.querySelector("#theme-label");
  const browserThemeColor = document.querySelector("#browser-theme-color");
  let isDark = localStorage.getItem(THEME_STORAGE_KEY) === "dark";

  const applyTheme = () => {
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    toggle.setAttribute("aria-label", `Włącz ${isDark ? "jasny" : "ciemny"} motyw`);
    icon.textContent = isDark ? "☀" : "☾";
    label.textContent = isDark ? "Jasny" : "Ciemny";
    browserThemeColor.content = isDark ? "#111916" : "#f5f4ed";
  };

  toggle.addEventListener("click", () => {
    isDark = !isDark;
    localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
    applyTheme();
  });

  applyTheme();
}
