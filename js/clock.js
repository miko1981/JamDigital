(() => {
  'use strict';

  const hoursEl = document.getElementById('hours');
  const minutesEl = document.getElementById('minutes');
  const secondsEl = document.getElementById('seconds');
  const dateEl = document.getElementById('date');
  const yearEl = document.getElementById('year');
  const fullscreenBtn = document.getElementById('fullscreenBtn');

  const TIME_ZONE = 'Asia/Jakarta';

  // Create Intl formatters once to avoid per-second object allocations
  const timeFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  });

  const dateFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  const yearFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: TIME_ZONE,
    year: 'numeric'
  });

  const last = {
    hour: '',
    minute: '',
    second: '',
    date: '',
    year: ''
  };

  let timerId = null;

  function renderClock() {
    const now = new Date();
    const parts = timeFmt.formatToParts(now);

    let hour = '';
    let minute = '';
    let second = '';

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.type === 'hour') hour = part.value;
      else if (part.type === 'minute') minute = part.value;
      else if (part.type === 'second') second = part.value;
    }

    const minuteChanged = minute !== last.minute;

    if (hour !== last.hour) {
      hoursEl.textContent = hour;
      last.hour = hour;
    }
    if (minuteChanged) {
      minutesEl.textContent = minute;
      last.minute = minute;
    }
    if (second !== last.second) {
      secondsEl.textContent = second;
      last.second = second;
    }

    // Update date & year only on first render or when the minute changes
    if (!last.date || minuteChanged) {
      const dateStr = dateFmt.format(now);
      const yearStr = yearFmt.format(now);

      if (dateStr !== last.date) {
        dateEl.textContent = dateStr;
        last.date = dateStr;
      }
      if (yearStr !== last.year) {
        yearEl.textContent = yearStr;
        last.year = yearStr;
      }
    }
  }

  function scheduleNextTick() {
    clearTimeout(timerId);
    if (document.hidden) return;

    renderClock();
    const delay = 1000 - (Date.now() % 1000);
    timerId = setTimeout(scheduleNextTick, delay);
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      clearTimeout(timerId);
      timerId = null;
      document.body.classList.add('is-paused');
    } else {
      document.body.classList.remove('is-paused');
      last.date = ''; // Refresh date in case day changed while hidden
      scheduleNextTick();
    }
  }

  function setupFullscreenButton() {
    if (!fullscreenBtn || !document.documentElement.requestFullscreen) {
      if (fullscreenBtn) fullscreenBtn.hidden = true;
      return;
    }

    fullscreenBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });
  }

  document.addEventListener('visibilitychange', handleVisibilityChange);
  setupFullscreenButton();
  scheduleNextTick();
})();
