/* ==========================================================================
   Habitly — Habits, LocalStorage Persistence & Daily Quote API
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "habitly_habits_v1";
  const THEME_STORAGE_KEY = "habitly_theme_v1";
  const QUOTE_API_URL = "https://dummyjson.com/quotes/random";

  const FALLBACK_QUOTES = [
    {
      quote: "Small daily improvements over time lead to stunning results.",
      author: "Robin Sharma",
    },
    {
      quote: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.",
      author: "Will Durant",
    },
    {
      quote: "Success is the sum of small efforts, repeated day in and day out.",
      author: "Robert Collier",
    },
    {
      quote: "Motivation is what gets you started. Habit is what keeps you going.",
      author: "Jim Ryun",
    },
    {
      quote: "First forget inspiration. Habit is more dependable.",
      author: "Octavia Butler",
    },
  ];

  const DEFAULT_HABITS = [
    { id: "habit-1", name: "Drink water", emoji: "💧", completedDates: [] },
    { id: "habit-2", name: "Read 20 pages", emoji: "📚", completedDates: [] },
    { id: "habit-3", name: "Morning run", emoji: "🏃", completedDates: [] },
    { id: "habit-4", name: "Meditate", emoji: "🧘", completedDates: [] },
    { id: "habit-5", name: "Code for 1 hour", emoji: "💻", completedDates: [] },
  ];

  // Application state
  let habits = loadHabits();
  let selectedEmoji = "💧";
  let activeFilter = "all";

  // DOM elements
  const dateSubtitleEl = document.getElementById("date-subtitle");
  const themeToggleBtn = document.getElementById("theme-toggle");

  const quoteTextEl = document.getElementById("quote-text");
  const quoteAuthorEl = document.getElementById("quote-author");
  const refreshQuoteBtn = document.getElementById("refresh-quote-btn");

  const statDoneTodayEl = document.getElementById("stat-done-today");
  const statBestStreakEl = document.getElementById("stat-best-streak");
  const statWeekRateEl = document.getElementById("stat-week-rate");

  const addHabitForm = document.getElementById("add-habit-form");
  const habitNameInput = document.getElementById("habit-name-input");
  const formFeedbackEl = document.getElementById("form-feedback");
  const emojiPickerEl = document.getElementById("emoji-picker");

  const weekChartEl = document.getElementById("week-chart");
  const filterPillsEl = document.getElementById("filter-pills");
  const habitsGridEl = document.getElementById("habits-grid");
  const resetDemoBtn = document.getElementById("reset-demo-btn");

  // --------------------------------------------------------------------------
  // Date Helpers (Local Timezone)
  // --------------------------------------------------------------------------

  function formatDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function getTodayKey() {
    return formatDateKey(new Date());
  }

  function getPastDateKey(daysAgo) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - daysAgo);
    return formatDateKey(date);
  }

  function renderHeaderDate() {
    dateSubtitleEl.textContent = new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  // --------------------------------------------------------------------------
  // Daily Quote API (async/await + Loading state + Fallback list)
  // --------------------------------------------------------------------------

  function renderQuote(quote, author) {
    quoteTextEl.textContent = `“${quote}”`;
    quoteAuthorEl.textContent = `— ${author}`;
  }

  function getRandomFallbackQuote() {
    const index = Math.floor(Math.random() * FALLBACK_QUOTES.length);
    return FALLBACK_QUOTES[index];
  }

  async function fetchDailyQuote() {
    quoteTextEl.textContent = "Loading...";
    quoteAuthorEl.textContent = "";
    refreshQuoteBtn.classList.add("is-loading");
    refreshQuoteBtn.disabled = true;

    try {
      const response = await fetch(QUOTE_API_URL);
      if (!response.ok) {
        throw new Error(`Quote API error: ${response.status}`);
      }

      const data = await response.json();
      const quote = typeof data.quote === "string" ? data.quote.trim() : "";
      const author =
        typeof data.author === "string" && data.author.trim()
          ? data.author.trim()
          : "Unknown";

      if (!quote) {
        throw new Error("Empty quote returned from API");
      }

      renderQuote(quote, author);
    } catch {
      const fallback = getRandomFallbackQuote();
      renderQuote(fallback.quote, fallback.author);
    } finally {
      refreshQuoteBtn.classList.remove("is-loading");
      refreshQuoteBtn.disabled = false;
    }
  }

  // --------------------------------------------------------------------------
  // Storage Helpers
  // --------------------------------------------------------------------------

  function cloneDefaultHabits() {
    return DEFAULT_HABITS.map((habit) => ({
      ...habit,
      completedDates: [...habit.completedDates],
    }));
  }

  function loadHabits() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        const seeded = cloneDefaultHabits();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return cloneDefaultHabits();
      }

      return parsed
        .filter((item) => item && typeof item.name === "string")
        .map((item, index) => ({
          id: typeof item.id === "string" ? item.id : `habit-${Date.now()}-${index}`,
          name: item.name.trim(),
          emoji: typeof item.emoji === "string" && item.emoji ? item.emoji : "💧",
          completedDates: Array.isArray(item.completedDates)
            ? [...new Set(item.completedDates.filter((d) => typeof d === "string"))]
            : [],
        }));
    } catch {
      return cloneDefaultHabits();
    }
  }

  function saveHabits(habitsList) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(habitsList));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }

  function loadTheme() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      applyTheme(saved === "light" ? "light" : "dark");
    } catch {
      applyTheme("dark");
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const iconSpan = themeToggleBtn.querySelector("span");
    if (iconSpan) {
      iconSpan.textContent = theme === "light" ? "🌙" : "☀️";
    }
    themeToggleBtn.setAttribute(
      "aria-label",
      theme === "light" ? "Switch to dark theme" : "Switch to light theme"
    );
  }

  // --------------------------------------------------------------------------
  // Streak & Summary Calculations
  // --------------------------------------------------------------------------

  function getCurrentStreak(completedDates) {
    if (!completedDates.length) {
      return 0;
    }

    const completedSet = new Set(completedDates);
    const todayKey = getTodayKey();
    const yesterdayKey = getPastDateKey(1);

    let offset = completedSet.has(todayKey) ? 0 : completedSet.has(yesterdayKey) ? 1 : -1;
    if (offset === -1) {
      return 0;
    }

    let streak = 0;
    while (completedSet.has(getPastDateKey(offset))) {
      streak += 1;
      offset += 1;
    }
    return streak;
  }

  function getLongestStreak(completedDates) {
    if (!completedDates.length) {
      return 0;
    }

    const uniqueSorted = [...new Set(completedDates)].sort();
    let best = 1;
    let current = 1;

    for (let i = 1; i < uniqueSorted.length; i += 1) {
      const prev = new Date(`${uniqueSorted[i - 1]}T00:00:00`);
      const curr = new Date(`${uniqueSorted[i]}T00:00:00`);
      const diffDays = Math.round((curr - prev) / 86400000);

      if (diffDays === 1) {
        current += 1;
        if (current > best) {
          best = current;
        }
      } else {
        current = 1;
      }
    }
    return best;
  }

  function renderSummaryStats(habitsList) {
    const todayKey = getTodayKey();
    const total = habitsList.length;
    const doneToday = habitsList.filter((h) => h.completedDates.includes(todayKey)).length;

    const bestStreak = habitsList.reduce((max, habit) => {
      return Math.max(max, getLongestStreak(habit.completedDates));
    }, 0);

    let weekRate = 0;
    if (total > 0) {
      let weeklyCompletions = 0;
      for (let i = 0; i < 7; i += 1) {
        const dayKey = getPastDateKey(i);
        weeklyCompletions += habitsList.filter((h) => h.completedDates.includes(dayKey)).length;
      }
      weekRate = Math.round((weeklyCompletions / (total * 7)) * 100);
    }

    statDoneTodayEl.textContent = `${doneToday}/${total}`;
    statBestStreakEl.textContent = `${bestStreak} ${bestStreak === 1 ? "day" : "days"}`;
    statWeekRateEl.textContent = `${weekRate}%`;
  }

  function renderWeekChart(habitsList) {
    weekChartEl.innerHTML = "";
    const total = habitsList.length;

    for (let daysAgo = 6; daysAgo >= 0; daysAgo -= 1) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - daysAgo);

      const dateKey = formatDateKey(date);
      const dayLabel = date.toLocaleDateString("en-US", { weekday: "short" });
      const completedCount =
        total > 0 ? habitsList.filter((h) => h.completedDates.includes(dateKey)).length : 0;
      const percent = total > 0 ? Math.round((completedCount / total) * 100) : 0;

      const col = document.createElement("div");
      col.className = daysAgo === 0 ? "day-column is-today" : "day-column";

      const percentSpan = document.createElement("span");
      percentSpan.className = "day-percent";
      percentSpan.textContent = `${percent}%`;

      const track = document.createElement("div");
      track.className = "day-bar-track";
      track.setAttribute("aria-hidden", "true");

      const fill = document.createElement("div");
      fill.className = "day-bar-fill";
      fill.style.height = `${percent}%`;
      track.appendChild(fill);

      const labelSpan = document.createElement("span");
      labelSpan.className = "day-label";
      labelSpan.textContent = dayLabel;

      col.append(percentSpan, track, labelSpan);
      weekChartEl.appendChild(col);
    }
  }

  // --------------------------------------------------------------------------
  // Render Function (Draws all habit cards from the array)
  // --------------------------------------------------------------------------

  function createTrashIcon() {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "15");
    svg.setAttribute("height", "15");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    ["M3 6h18", "M8 6V4h8v2", "M19 6l-1 14H6L5 6", "M10 11v6", "M14 11v6"].forEach((d) => {
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    });

    return svg;
  }

  function createCheckIcon() {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "11");
    svg.setAttribute("height", "11");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "3");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const polyline = document.createElementNS(svgNS, "polyline");
    polyline.setAttribute("points", "20 6 9 17 4 12");
    svg.appendChild(polyline);

    return svg;
  }

  function renderEmptyState(isFilteredEmpty) {
    const emptyBox = document.createElement("div");
    emptyBox.className = "empty-state";

    const icon = document.createElement("p");
    icon.className = "empty-state-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = isFilteredEmpty ? "🔍" : "🌱";

    const title = document.createElement("h3");
    title.className = "empty-state-title";
    title.textContent = isFilteredEmpty
      ? "No habits match this filter"
      : "No habits yet";

    const subtitle = document.createElement("p");
    subtitle.className = "empty-state-subtitle";
    subtitle.textContent = isFilteredEmpty
      ? "Try switching filters or completing a habit for today."
      : "Add your first habit above to start building daily momentum.";

    emptyBox.append(icon, title, subtitle);
    habitsGridEl.appendChild(emptyBox);
  }

  function renderHabits(habitsList) {
    renderSummaryStats(habitsList);
    renderWeekChart(habitsList);

    habitsGridEl.innerHTML = "";
    const todayKey = getTodayKey();

    if (habitsList.length === 0) {
      renderEmptyState(false);
      return;
    }

    const filteredHabits = habitsList.filter((habit) => {
      const isDone = habit.completedDates.includes(todayKey);
      if (activeFilter === "done") return isDone;
      if (activeFilter === "pending") return !isDone;
      return true;
    });

    if (filteredHabits.length === 0) {
      renderEmptyState(true);
      return;
    }

    filteredHabits.forEach((habit) => {
      const isDoneToday = habit.completedDates.includes(todayKey);
      const streakCount = getCurrentStreak(habit.completedDates);

      const card = document.createElement("article");
      card.className = isDoneToday ? "habit-card is-done" : "habit-card";
      card.dataset.id = habit.id;

      // Top row
      const cardTop = document.createElement("div");
      cardTop.className = "habit-card-top";

      const meta = document.createElement("div");
      meta.className = "habit-meta";

      const iconBox = document.createElement("div");
      iconBox.className = "habit-icon";
      iconBox.setAttribute("aria-hidden", "true");
      iconBox.textContent = habit.emoji;

      const info = document.createElement("div");
      info.className = "habit-info";

      const nameEl = document.createElement("h3");
      nameEl.className = "habit-name";
      nameEl.textContent = habit.name;
      nameEl.title = habit.name;

      const streakEl = document.createElement("p");
      streakEl.className = "habit-streak";
      const streakStrong = document.createElement("strong");
      streakStrong.textContent = String(streakCount);
      streakEl.append(
        document.createTextNode("🔥 "),
        streakStrong,
        document.createTextNode(` ${streakCount === 1 ? "day" : "days"} streak`)
      );

      info.append(nameEl, streakEl);
      meta.append(iconBox, info);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "delete-btn";
      deleteBtn.setAttribute("aria-label", `Delete ${habit.name}`);
      deleteBtn.title = "Delete habit";
      deleteBtn.appendChild(createTrashIcon());
      deleteBtn.addEventListener("click", () => deleteHabit(habit.id));

      cardTop.append(meta, deleteBtn);

      // Complete button
      const completeBtn = document.createElement("button");
      completeBtn.type = "button";
      completeBtn.className = isDoneToday ? "mark-done-btn is-done" : "mark-done-btn";
      completeBtn.setAttribute("aria-pressed", String(isDoneToday));

      const circle = document.createElement("span");
      circle.className = "check-circle";
      circle.setAttribute("aria-hidden", "true");
      if (isDoneToday) {
        circle.appendChild(createCheckIcon());
      }

      const btnText = document.createElement("span");
      btnText.textContent = isDoneToday ? "Completed today" : "Mark as done";

      completeBtn.append(circle, btnText);
      completeBtn.addEventListener("click", () => toggleHabitToday(habit.id));

      card.append(cardTop, completeBtn);
      habitsGridEl.appendChild(card);
    });
  }

  // --------------------------------------------------------------------------
  // Actions (Add, Complete Today, Delete, Filter, Reset)
  // --------------------------------------------------------------------------

  function showFormError(message) {
    formFeedbackEl.textContent = message;
    formFeedbackEl.className = "form-feedback is-error";
    formFeedbackEl.hidden = false;
    habitNameInput.classList.add("is-invalid");
    habitNameInput.focus();
  }

  function clearFormError() {
    formFeedbackEl.textContent = "";
    formFeedbackEl.hidden = true;
    habitNameInput.classList.remove("is-invalid");
  }

  function addHabit(rawName) {
    const trimmedName = rawName.trim();

    if (!trimmedName) {
      showFormError("Please enter a habit name before adding.");
      return;
    }

    const duplicate = habits.some(
      (habit) => habit.name.toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      showFormError(`"${trimmedName}" is already in your habits list.`);
      return;
    }

    const newHabit = {
      id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      emoji: selectedEmoji,
      completedDates: [],
    };

    habits.push(newHabit);
    saveHabits(habits);
    clearFormError();
    habitNameInput.value = "";
    renderHabits(habits);
  }

  function toggleHabitToday(habitId) {
    const habit = habits.find((item) => item.id === habitId);
    if (!habit) return;

    const todayKey = getTodayKey();
    const dateIndex = habit.completedDates.indexOf(todayKey);

    if (dateIndex === -1) {
      habit.completedDates.push(todayKey);
    } else {
      habit.completedDates.splice(dateIndex, 1);
    }

    saveHabits(habits);
    renderHabits(habits);
  }

  function deleteHabit(habitId) {
    const habit = habits.find((item) => item.id === habitId);
    if (!habit) return;

    const confirmed = window.confirm(`Remove "${habit.name}" from your habits?`);
    if (!confirmed) return;

    habits = habits.filter((item) => item.id !== habitId);
    saveHabits(habits);
    renderHabits(habits);
  }

  // --------------------------------------------------------------------------
  // Event Listeners
  // --------------------------------------------------------------------------

  addHabitForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addHabit(habitNameInput.value);
  });

  habitNameInput.addEventListener("input", () => {
    if (!formFeedbackEl.hidden) {
      clearFormError();
    }
  });

  emojiPickerEl.addEventListener("click", (event) => {
    const button = event.target.closest(".emoji-option");
    if (!button) return;

    selectedEmoji = button.dataset.emoji || "💧";
    emojiPickerEl.querySelectorAll(".emoji-option").forEach((opt) => {
      const isMatch = opt === button;
      opt.classList.toggle("is-selected", isMatch);
      opt.setAttribute("aria-pressed", String(isMatch));
    });
  });

  filterPillsEl.addEventListener("click", (event) => {
    const pill = event.target.closest(".filter-pill");
    if (!pill) return;

    activeFilter = pill.dataset.filter || "all";
    filterPillsEl.querySelectorAll(".filter-pill").forEach((btn) => {
      const isMatch = btn === pill;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-pressed", String(isMatch));
    });

    renderHabits(habits);
  });

  themeToggleBtn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  });

  refreshQuoteBtn.addEventListener("click", () => {
    fetchDailyQuote();
  });

  resetDemoBtn.addEventListener("click", () => {
    const confirmed = window.confirm("Reset habits back to the default demo list?");
    if (!confirmed) return;

    habits = cloneDefaultHabits();
    saveHabits(habits);
    clearFormError();
    renderHabits(habits);
  });

  // --------------------------------------------------------------------------
  // Initial Boot
  // --------------------------------------------------------------------------

  loadTheme();
  renderHeaderDate();
  fetchDailyQuote();
  renderHabits(habits);
})();
