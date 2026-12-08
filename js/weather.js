(() => {
  'use strict';

  const iconEl = document.getElementById('weatherIcon');
  const conditionEl = document.getElementById('weatherCondition');
  const updatedEl = document.getElementById('weatherUpdated');
  const tempEl = document.getElementById('weatherTemp');
  const humidityEl = document.getElementById('weatherHumidity');

  if (!conditionEl || !tempEl || !humidityEl) return;

  // Karangkates, Kec. Sumberpucung, Kab. Malang, Jawa Timur
  const WEATHER_URL =
    'https://api.open-meteo.com/v1/forecast?latitude=-8.1547&longitude=112.4539&current=temperature_2m,relative_humidity_2m,weather_code,is_day&timezone=Asia%2FJakarta';
  const REFRESH_INTERVAL_MS = 60 * 1000;
  const REQUEST_TIMEOUT_MS = 8000;

  const updateTimeFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  });

  const ICONS = {
    sun:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="4"/>' +
      '<path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>' +
      '</svg>',
    moon:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/>' +
      '</svg>',
    partlyCloudy:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 2v2M4.93 4.93l1.41 1.41M20 12h2M19.07 4.93l-1.41 1.41M15.95 11.65a4 4 0 0 0-7.45-1.15"/>' +
      '<path d="M17.5 19H7a4 4 0 0 1-.5-7.97A5 5 0 0 1 16.3 10a3.5 3.5 0 0 1 1.2 9Z"/>' +
      '</svg>',
    cloudy:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M17.5 19H7a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.2 9.5a3.5 3.5 0 0 1 .3 9.5Z"/>' +
      '</svg>',
    fog:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M4 14h16M4 18h12M6 10h13a3 3 0 0 0-.5-5.96A4.5 4.5 0 0 0 9.6 5.4"/>' +
      '</svg>',
    rain:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M17.5 15H7a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.2 5.5a3.5 3.5 0 0 1 .3 9.5Z"/>' +
      '<path d="M8 19v2m4-2v2m4-2v2"/>' +
      '</svg>',
    thunder:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M17.5 15H7a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.2 5.5a3.5 3.5 0 0 1 .3 9.5Z"/>' +
      '<path d="m13 15-2.5 4h3L11 23"/>' +
      '</svg>'
  };

  function describeWeather(code, isDay) {
    if (code === 0) return { label: 'Cerah', icon: isDay ? 'sun' : 'moon' };
    if (code === 1) return { label: 'Cerah Berawan', icon: isDay ? 'partlyCloudy' : 'moon' };
    if (code === 2) return { label: 'Berawan Sebagian', icon: isDay ? 'partlyCloudy' : 'cloudy' };
    if (code === 3) return { label: 'Mendung', icon: 'cloudy' };
    if (code === 45 || code === 48) return { label: 'Berkabut', icon: 'fog' };
    if (code >= 51 && code <= 57) return { label: 'Gerimis', icon: 'rain' };
    if (code === 61 || code === 80) return { label: 'Hujan Ringan', icon: 'rain' };
    if (code === 63 || code === 81) return { label: 'Hujan Sedang', icon: 'rain' };
    if (code === 65 || code === 82 || code === 66 || code === 67) {
      return { label: 'Hujan Lebat', icon: 'rain' };
    }
    if (code >= 95) return { label: 'Hujan Petir', icon: 'thunder' };
    return { label: 'Berawan', icon: 'cloudy' };
  }

  let refreshTimerId = null;
  let lastSuccessAt = 0;
  let isFetching = false;

  async function fetchWeather() {
    if (isFetching) return;
    isFetching = true;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(WEATHER_URL, {
        signal: controller.signal,
        cache: 'no-store'
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const current = data && data.current;
      if (!current || typeof current.temperature_2m !== 'number') {
        throw new Error('Data cuaca tidak valid');
      }

      const temp = current.temperature_2m.toFixed(1).replace('.', ',');
      const humidity = Math.round(current.relative_humidity_2m);
      const info = describeWeather(current.weather_code, current.is_day !== 0);

      tempEl.textContent = `${temp}°C`;
      humidityEl.textContent = `${humidity}%`;
      conditionEl.textContent = info.label;
      if (iconEl) iconEl.innerHTML = ICONS[info.icon] || ICONS.cloudy;

      lastSuccessAt = Date.now();
      if (updatedEl) {
        updatedEl.textContent = `• Update ${updateTimeFmt.format(new Date(lastSuccessAt))} WIB`;
      }
    } catch {
      if (!lastSuccessAt) {
        conditionEl.textContent = 'Cuaca tidak tersedia';
        if (updatedEl) updatedEl.textContent = '';
      } else if (updatedEl) {
        updatedEl.textContent = `• Terakhir ${updateTimeFmt.format(new Date(lastSuccessAt))} WIB`;
      }
    } finally {
      clearTimeout(timeoutId);
      isFetching = false;
    }
  }

  function scheduleWeatherPoll() {
    clearInterval(refreshTimerId);
    if (document.hidden) return;
    refreshTimerId = setInterval(fetchWeather, REFRESH_INTERVAL_MS);
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      clearInterval(refreshTimerId);
      refreshTimerId = null;
      return;
    }

    if (Date.now() - lastSuccessAt >= REFRESH_INTERVAL_MS) {
      fetchWeather();
    }
    scheduleWeatherPoll();
  }

  document.addEventListener('visibilitychange', handleVisibilityChange);
  fetchWeather();
  scheduleWeatherPoll();
})();
