/* ==========================================================================
   HABITLY — Interactive Habit Tracker Logic (Vanilla ES6+)
   CodGen Frontend Internship (Week 2)
   ========================================================================== */

(function () {
  "use strict";

  /* 1. Constants & Initial Data
     ---------------------------------------------------------------------- */
  const STORAGE_KEY = "habitly_habits_v2";
  const QUOTE_API_URL = "https://dummyjson.com/quotes/random";
  const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
  const DEFAULT_EMOJI = "🎯";

  const EMOJI_OPTIONS = [
    { symbol: "📚", label: "Books" },
    { symbol: "🏃", label: "Running" },
    { symbol: "💧", label: "Water droplet" },
    { symbol: "🧘", label: "Meditation" },
    { symbol: "💻", label: "Laptop" },
    { symbol: "🎯", label: "Target" },
    { symbol: "🎨", label: "Art palette" },
    { symbol: "🎵", label: "Music" },
    { symbol: "🥗", label: "Healthy salad" },
    { symbol: "🚶", label: "Walking" },
    { symbol: "💤", label: "Sleep" },
    { symbol: "✍️", label: "Writing" },
  ];

  const DEFAULT_HABITS = [
    {
      id: "habit-reading",
      name: "Reading",
      emoji: "📚",
      description: "Read at least 20 pages today.",
      completedDates: [],
    },
    {
      id: "habit-exercise",
      name: "Exercise",
      emoji: "🏃",
      description: "Move your body and stay active.",
      completedDates: [],
    },
    {
      id: "habit-water",
      name: "Drink Water",
      emoji: "💧",
      description: "Stay hydrated throughout the day.",
      completedDates: [],
    },
    {
      id: "habit-meditation",
      name: "Meditation",
      emoji: "🧘",
      description: "Take a few minutes to reset your mind.",
      completedDates: [],
    },
    {
      id: "habit-coding",
      name: "Coding",
      emoji: "💻",
      description: "Practice and improve your technical skills.",
      completedDates: [],
    },
  ];

  const HABIT_ACCENT_MAP = {
    "habit-reading": "reading",
    "habit-exercise": "exercise",
    "habit-water": "water",
    "habit-meditation": "meditation",
    "habit-coding": "coding",
  };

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
      quote: "You do not rise to the level of your goals. You fall to the level of your systems.",
      author: "James Clear",
    },
    {
      quote: "First we make our habits, then our habits make us.",
      author: "John Dryden",
    },
  ];

  /* 2. Application State & DOM Cache
     ---------------------------------------------------------------------- */
  let habits = [];
  let selectedEmoji = DEFAULT_EMOJI;
  const dom = {};

  /* 3. Utility Helpers
     ---------------------------------------------------------------------- */
  function escapeHTML(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getTodayDate() {
    // Use local timezone (en-CA formats as YYYY-MM-DD) to avoid UTC date shifts.
    return new Date().toLocaleDateString("en-CA");
  }

  function formatDisplayDate(date) {
    return date.toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  }

  function getGreeting(date) {
    const hour = date.getHours();
    if (hour < 12) return "Good morning!";
    if (hour < 17) return "Good afternoon!";
    return "Good evening!";
  }

  function generateHabitId() {
    if (
      typeof window.crypto !== "undefined" &&
      typeof window.crypto.randomUUID === "function"
    ) {
      return `habit-${window.crypto.randomUUID()}`;
    }
    return `habit-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function cloneDefaultHabits() {
    return DEFAULT_HABITS.map((habit) => ({
      id: habit.id,
      name: habit.name,
      emoji: habit.emoji,
      description: habit.description,
      completedDates: [],
    }));
  }

  function getAccentVariant(habitId) {
    return HABIT_ACCENT_MAP[habitId] || "custom";
  }

  function isValidHabitObject(item) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return false;
    }
    const hasId = typeof item.id === "string" && item.id.trim().length > 0;
    const hasName =
      typeof item.name === "string" && item.name.trim().length > 0;
    const hasEmoji =
      typeof item.emoji === "string" && item.emoji.trim().length > 0;
    const hasDates = Array.isArray(item.completedDates);
    return hasId && hasName && hasEmoji && hasDates;
  }

  function normalizeLoadedHabits(parsed) {
    if (!Array.isArray(parsed)) {
      return null;
    }
    if (parsed.length === 0) {
      return [];
    }
    const validItems = parsed.filter(isValidHabitObject).map((item) => {
      const uniqueDates = Array.from(
        new Set(
          item.completedDates.filter(
            (dateStr) =>
              typeof dateStr === "string" && DATE_PATTERN.test(dateStr)
          )
        )
      );

      const normalized = {
        id: item.id.trim(),
        name: item.name.trim(),
        emoji: item.emoji.trim(),
        completedDates: uniqueDates,
      };

      if (typeof item.description === "string" && item.description.trim()) {
        normalized.description = item.description.trim();
      }

      return normalized;
    });

    // If every entry was corrupted, fall back to defaults instead of wiping data silently.
    return validItems.length > 0 ? validItems : null;
  }

  function getRandomFallbackQuote() {
    const index = Math.floor(Math.random() * FALLBACK_QUOTES.length);
    return FALLBACK_QUOTES[index];
  }

  /* 4. localStorage Persistence
     ---------------------------------------------------------------------- */
  function loadHabits() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        return null;
      }
      const parsed = JSON.parse(raw);
      return normalizeLoadedHabits(parsed);
    } catch (error) {
      console.warn("Habitly: Could not load habits from localStorage.", error);
      return null;
    }
  }

  function saveHabits() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
    } catch (error) {
      console.warn("Habitly: Could not save habits to localStorage.", error);
    }
  }

  /* 5. Rendering
     ---------------------------------------------------------------------- */
  function renderHeaderContext() {
    const now = new Date();
    dom.currentDate.textContent = formatDisplayDate(now);
    dom.currentDate.setAttribute("datetime", getTodayDate());
    dom.greetingHeading.textContent = getGreeting(now);
  }

  function renderEmojiPicker() {
    dom.emojiPicker.innerHTML = EMOJI_OPTIONS.map((option) => {
      const isSelected = option.symbol === selectedEmoji;
      return `
        <button
          type="button"
          class="emoji-option${isSelected ? " is-selected" : ""}"
          data-emoji="${escapeHTML(option.symbol)}"
          aria-pressed="${isSelected}"
          aria-label="Select ${escapeHTML(option.label)} emoji"
          title="${escapeHTML(option.label)}"
        >${escapeHTML(option.symbol)}</button>
      `;
    }).join("");
  }

  function setSelectedEmoji(emoji) {
    selectedEmoji = emoji;
    const buttons = dom.emojiPicker.querySelectorAll(".emoji-option");
    buttons.forEach((btn) => {
      const isSelected = btn.dataset.emoji === emoji;
      btn.classList.toggle("is-selected", isSelected);
      btn.setAttribute("aria-pressed", String(isSelected));
    });
  }

  function createHabitCard(habit) {
    const today = getTodayDate();
    const isCompleted = habit.completedDates.includes(today);
    const accentVariant = getAccentVariant(habit.id);

    const safeId = escapeHTML(habit.id);
    const safeName = escapeHTML(habit.name);
    const safeEmoji = escapeHTML(habit.emoji);
    const descriptionMarkup = habit.description
      ? `<p class="habit-description">${escapeHTML(habit.description)}</p>`
      : "";

    const statusMarkup = isCompleted
      ? `<span class="status-pill status-pill--done">Done today</span>`
      : `<span class="status-pill status-pill--todo"><span class="pill-dot" aria-hidden="true"></span>To do</span>`;

    const completeButtonContent = isCompleted
      ? `Completed ✓`
      : `<svg class="btn-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
           <path d="M5 12.5L9.5 17L19 7.5" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" />
         </svg>
         Complete`;

    const completeAriaLabel = isCompleted
      ? `Mark ${safeName} as not completed today`
      : `Mark ${safeName} complete today`;

    return `
      <article
        class="habit-card habit-card--${accentVariant}${isCompleted ? " is-completed" : ""}"
        data-habit-id="${safeId}"
      >
        <div class="habit-top">
          <span class="habit-emoji" aria-hidden="true">${safeEmoji}</span>
          ${statusMarkup}
        </div>
        <div class="habit-body">
          <h3 class="habit-title">${safeName}</h3>
          ${descriptionMarkup}
        </div>
        <div class="habit-actions">
          <button
            type="button"
            class="btn-complete${isCompleted ? " is-completed" : ""}"
            data-action="toggle"
            data-habit-id="${safeId}"
            aria-pressed="${isCompleted}"
            aria-label="${completeAriaLabel}"
          >
            ${completeButtonContent}
          </button>
          <button
            type="button"
            class="btn-delete"
            data-action="delete"
            data-habit-id="${safeId}"
            aria-label="Delete ${safeName}"
            title="Delete habit"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 7H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              <path d="M9 7V5C9 4.45 9.45 4 10 4H14C14.55 4 15 4.45 15 5V7" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              <path d="M6 7L7 19C7.08 19.57 7.56 20 8.14 20H15.86C16.44 20 16.92 19.57 17 19L18 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M10 11V16M14 11V16" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </article>
    `;
  }

  function updateDailySummary() {
    const today = getTodayDate();
    const total = habits.length;
    const completed = habits.filter((habit) =>
      habit.completedDates.includes(today)
    ).length;
    const remaining = total - completed;

    dom.statDoneValue.textContent = `${completed}/${total}`;
    dom.statRemainingValue.textContent = String(remaining);
    dom.statTotalValue.textContent = String(total);

    if (total === 0) {
      dom.statDoneMeta.textContent = "No habits added yet";
      dom.statRemainingMeta.textContent = "Add a habit to begin";
      dom.statTotalMeta.textContent = "Active habits tracked";
      return;
    }

    if (completed === total) {
      dom.statDoneMeta.textContent = "All habits completed today!";
      dom.statRemainingMeta.textContent = "You're all caught up";
    } else if (completed === 0) {
      dom.statDoneMeta.textContent = "Ready to start today";
      dom.statRemainingMeta.textContent = "Left to complete today";
    } else {
      dom.statDoneMeta.textContent = "Habits completed today";
      dom.statRemainingMeta.textContent = "Left to complete today";
    }

    dom.statTotalMeta.textContent =
      total === 1 ? "Active habit tracked" : "Active habits tracked";
  }

  function renderHabits() {
    const hasHabits = habits.length > 0;

    if (hasHabits) {
      dom.habitsGrid.innerHTML = habits.map(createHabitCard).join("");
      dom.habitsGrid.hidden = false;
      dom.emptyState.hidden = true;
    } else {
      dom.habitsGrid.innerHTML = "";
      dom.habitsGrid.hidden = true;
      dom.emptyState.hidden = false;
    }

    updateDailySummary();
  }

  function showValidationMessage(message, type) {
    dom.formFeedback.textContent = message;
    dom.formFeedback.className = "form-feedback";
    dom.habitNameInput.classList.remove("is-invalid");

    if (type === "error") {
      dom.formFeedback.classList.add("is-error");
      dom.habitNameInput.classList.add("is-invalid");
      dom.habitNameInput.setAttribute("aria-invalid", "true");
    } else if (type === "success") {
      dom.formFeedback.classList.add("is-success");
      dom.habitNameInput.removeAttribute("aria-invalid");
    } else {
      dom.habitNameInput.removeAttribute("aria-invalid");
    }
  }

  /* 6. Habit CRUD Actions
     ---------------------------------------------------------------------- */
  function addHabit(rawName, emoji) {
    const trimmedName = rawName.trim();

    if (!trimmedName) {
      showValidationMessage(
        "Please enter a habit name before adding.",
        "error"
      );
      dom.habitNameInput.focus();
      return;
    }

    const normalizedName = trimmedName.toLowerCase();
    const isDuplicate = habits.some(
      (habit) => habit.name.trim().toLowerCase() === normalizedName
    );

    if (isDuplicate) {
      showValidationMessage(
        `"${trimmedName}" already exists in your habit list.`,
        "error"
      );
      dom.habitNameInput.focus();
      return;
    }

    const newHabit = {
      id: generateHabitId(),
      name: trimmedName,
      emoji: emoji || DEFAULT_EMOJI,
      completedDates: [],
    };

    habits.push(newHabit);
    saveHabits();
    renderHabits();

    dom.habitNameInput.value = "";
    setSelectedEmoji(DEFAULT_EMOJI);
    showValidationMessage(`"${trimmedName}" added to your habits!`, "success");
    dom.habitNameInput.focus();
  }

  function toggleHabitCompletion(habitId) {
    const habit = habits.find((item) => item.id === habitId);
    if (!habit) {
      return;
    }

    const today = getTodayDate();
    const existingIndex = habit.completedDates.indexOf(today);

    if (existingIndex === -1) {
      habit.completedDates.push(today);
    } else {
      habit.completedDates.splice(existingIndex, 1);
    }

    saveHabits();
    renderHabits();
  }

  function deleteHabit(habitId) {
    const habit = habits.find((item) => item.id === habitId);
    if (!habit) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${habit.name}"? This cannot be undone.`
    );
    if (!confirmed) {
      return;
    }

    habits = habits.filter((item) => item.id !== habitId);
    saveHabits();
    renderHabits();
    showValidationMessage("", "clear");
  }

  /* 7. Daily Quote API Integration
     ---------------------------------------------------------------------- */
  function renderQuote(quoteData, isLoading) {
    if (isLoading) {
      dom.quoteText.textContent = "Finding your daily inspiration...";
      dom.quoteText.classList.add("is-loading");
      dom.quoteAuthor.textContent = "";
      dom.quoteAuthor.hidden = true;
      return;
    }

    dom.quoteText.textContent = `"${quoteData.quote}"`;
    dom.quoteText.classList.remove("is-loading");
    dom.quoteAuthor.textContent = `— ${quoteData.author || "Unknown"}`;
    dom.quoteAuthor.hidden = false;
  }

  async function fetchDailyQuote() {
    renderQuote(null, true);

    try {
      const response = await fetch(QUOTE_API_URL);
      if (!response.ok) {
        throw new Error(`Quote API responded with status ${response.status}`);
      }

      const data = await response.json();
      if (!data || typeof data.quote !== "string" || !data.quote.trim()) {
        throw new Error("Quote API returned malformed data");
      }

      renderQuote(
        {
          quote: data.quote.trim(),
          author:
            typeof data.author === "string" && data.author.trim()
              ? data.author.trim()
              : "Unknown",
        },
        false
      );
    } catch (error) {
      console.warn(
        "Habitly: Using fallback quote because API request failed.",
        error
      );
      renderQuote(getRandomFallbackQuote(), false);
    }
  }

  /* 8. Event Wiring & Initialization
     ---------------------------------------------------------------------- */
  function bindEvents() {
    dom.addHabitForm.addEventListener("submit", (event) => {
      event.preventDefault();
      addHabit(dom.habitNameInput.value, selectedEmoji);
    });

    dom.habitNameInput.addEventListener("input", () => {
      if (dom.formFeedback.textContent) {
        showValidationMessage("", "clear");
      }
    });

    dom.emojiPicker.addEventListener("click", (event) => {
      const optionButton = event.target.closest(".emoji-option");
      if (!optionButton) {
        return;
      }
      setSelectedEmoji(optionButton.dataset.emoji);
    });

    // Event delegation for dynamically rendered habit cards.
    dom.habitsGrid.addEventListener("click", (event) => {
      const actionButton = event.target.closest("[data-action]");
      if (!actionButton) {
        return;
      }

      const habitId = actionButton.dataset.habitId;
      const action = actionButton.dataset.action;

      if (action === "toggle") {
        toggleHabitCompletion(habitId);
      } else if (action === "delete") {
        deleteHabit(habitId);
      }
    });
  }

  function cacheDomElements() {
    dom.currentDate = document.getElementById("current-date");
    dom.greetingHeading = document.getElementById("greeting-heading");

    dom.statDoneValue = document.getElementById("stat-done-value");
    dom.statDoneMeta = document.getElementById("stat-done-meta");
    dom.statRemainingValue = document.getElementById("stat-remaining-value");
    dom.statRemainingMeta = document.getElementById("stat-remaining-meta");
    dom.statTotalValue = document.getElementById("stat-total-value");
    dom.statTotalMeta = document.getElementById("stat-total-meta");

    dom.quoteText = document.getElementById("quote-text");
    dom.quoteAuthor = document.getElementById("quote-author");

    dom.addHabitForm = document.getElementById("add-habit-form");
    dom.habitNameInput = document.getElementById("habit-name-input");
    dom.emojiPicker = document.getElementById("emoji-picker");
    dom.formFeedback = document.getElementById("form-feedback");

    dom.habitsGrid = document.getElementById("habits-grid");
    dom.emptyState = document.getElementById("empty-state");
  }

  function initializeApp() {
    cacheDomElements();
    renderHeaderContext();
    renderEmojiPicker();

    const storedHabits = loadHabits();
    if (storedHabits !== null) {
      habits = storedHabits;
    } else {
      habits = cloneDefaultHabits();
    }

    bindEvents();
    renderHabits();
    fetchDailyQuote();
  }

  initializeApp();
})();
