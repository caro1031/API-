// ============================================
// CONFIGURACIÓN DE APIs
// ============================================

const WEATHER_API_KEY = 'fd60857bfb1e2396e7e5a8d96d3aa2aa';
const WEATHER_CITY_URL = 'https://api.openweathermap.org/data/2.5/weather';
const EXCHANGE_API_URL = 'https://api.exchangerate.host/latest';

// ============================================
// Helpers
// ============================================

function setLoading(targetElement, message = 'Cargando...') {
  targetElement.innerHTML = `<p class="loading">${message}</p>`;
}

function setError(targetElement, message) {
  targetElement.innerHTML = `<p class="error">Error: ${message}</p>`;
}

// ============================================
// SECCIÓN: API DE CLIMA
// ============================================

async function getWeather() {
  const cityInput = document.getElementById('city');
  const resultDiv = document.getElementById('weatherResult');

  if (!cityInput) return;
  const city = cityInput.value.trim();

  if (!city) {
    resultDiv.innerHTML = '<p class="error">Por favor, ingresa una ciudad.</p>';
    return;
  }

  setLoading(resultDiv, 'Buscando ubicación...');

  try {
    // 1️⃣ Obtener coordenadas de la ciudad
    const cityUrl = `${WEATHER_CITY_URL}?q=${encodeURIComponent(city)}&appid=${WEATHER_API_KEY}&units=metric&lang=es`;
    const cityResponse = await fetch(cityUrl);

    if (!cityResponse.ok) {
      // Si la API devuelve 404, etc.
      const errText = await cityResponse.text().catch(() => cityResponse.statusText);
      throw new Error(`Ciudad no encontrada (${cityResponse.status}): ${errText}`);
    }

    const cityData = await cityResponse.json();

    if (!cityData.coord) throw new Error('No se recibieron coordenadas de la ciudad');

    const { lat, lon } = cityData.coord;

    // 2️⃣ Usar One Call API con las coordenadas
    await getWeatherByCoords(cityData.name, cityData.sys?.country ?? '', lat, lon);

  } catch (error) {
    setError(resultDiv, error.message);
  }
}

async function getWeatherByCoords(cityName, country, lat, lon) {
  const resultDiv = document.getElementById('weatherResult');
  setLoading(resultDiv, 'Cargando datos del clima...');

  // Usamos template literal correctamente (backticks)
  const url = `${WEATHER_ONECALL_URL}?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&exclude=minutely,alerts&appid=${WEATHER_API_KEY}&units=metric&lang=es`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      const txt = await response.text().catch(() => response.statusText);
      throw new Error(`Respuesta no válida (${response.status}): ${txt}`);
    }

    const data = await response.json();
    displayWeatherData(cityName, country, data);

  } catch (error) {
    setError(resultDiv, error.message);
  }
}

function displayWeatherData(city, country, data) {
  const resultDiv = document.getElementById('weatherResult');

  if (!data || !data.current) {
    setError(resultDiv, 'Respuesta de clima incompleta');
    return;
  }

  const current = data.current;
  // Protección por si no existe weather
  const weatherDesc = (current.weather && current.weather[0] && current.weather[0].description) ? current.weather[0].description : 'No disponible';

  const html = `
    <h3>Clima en ${city}${country ? ', ' + country : ''}</h3>
    <div class="result-item"><strong>Temperatura:</strong> ${Math.round(current.temp)}°C</div>
    <div class="result-item"><strong>Sensación térmica:</strong> ${Math.round(current.feels_like)}°C</div>
    <div class="result-item"><strong>Humedad:</strong> ${current.humidity}%</div>
    <div class="result-item"><strong>Condición:</strong> ${weatherDesc}</div>
    <div class="result-item"><strong>Viento:</strong> ${current.wind_speed ?? 'N/A'} m/s</div>
  `;
  resultDiv.innerHTML = html;
}

// ============================================
// SECCIÓN: API DE TASAS DE CAMBIO
// ============================================

async function getExchangeRate() {
  const fromCurrencyEl = document.getElementById('fromCurrency');
  const toCurrencyEl = document.getElementById('toCurrency');
  const amountEl = document.getElementById('amount');
  const resultDiv = document.getElementById('exchangeResult');

  if (!fromCurrencyEl || !toCurrencyEl || !amountEl || !resultDiv) return;

  const fromCurrency = (fromCurrencyEl.value || '').toUpperCase();
  const toCurrency = (toCurrencyEl.value || '').toUpperCase();
  const amount = parseFloat(amountEl.value);

  if (!fromCurrency || !toCurrency) {
    setError(resultDiv, 'Debes seleccionar ambas monedas.');
    return;
  }

  if (isNaN(amount) || amount <= 0) {
    setError(resultDiv, 'Por favor, ingresa una cantidad válida.');
    return;
  }

  setLoading(resultDiv, 'Consultando tasas de cambio...');

  // Asegurarse de usar template literal
  const url = `${EXCHANGE_API_URL}?base=${encodeURIComponent(fromCurrency)}&symbols=${encodeURIComponent(toCurrency)}`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      const txt = await response.text().catch(() => response.statusText);
      throw new Error(`Error al obtener las tasas (${response.status}): ${txt}`);
    }

    const data = await response.json();

    // Verificamos que la API devolvió la tasa
    const rate = data.rates && data.rates[toCurrency];
    if (rate == null) {
      throw new Error(`Tasa no disponible para ${toCurrency}`);
    }

    const convertedAmount = (amount * rate).toFixed(2);

    const html = `
      <h3>Conversión de Moneda</h3>
      <div class="result-item"><strong>Tasa de cambio:</strong> 1 ${fromCurrency} = ${rate.toFixed(4)} ${toCurrency}</div>
      <div class="result-item"><strong>Resultado:</strong> ${amount} ${fromCurrency} = ${convertedAmount} ${toCurrency}</div>
      <div class="result-item"><strong>Fecha:</strong> ${data.date ?? 'No disponible'}</div>
    `;
    resultDiv.innerHTML = html;

  } catch (error) {
    setError(resultDiv, error.message);
  }
}

// ============================================
// EVENT LISTENERS (DOM listo)
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  const cityEl = document.getElementById('city');
  const amountEl = document.getElementById('amount');
  const weatherBtn = document.getElementById('getWeatherBtn');
  const exchangeBtn = document.getElementById('getExchangeBtn');

  if (cityEl) {
    cityEl.addEventListener('keypress', function (e) {
      if (e.key === 'Enter') getWeather();
    });
  }

  if (amountEl) {
    amountEl.addEventListener('keypress', function (e) {
      if (e.key === 'Enter') getExchangeRate();
    });
  }

  if (weatherBtn) weatherBtn.addEventListener('click', getWeather);
  if (exchangeBtn) exchangeBtn.addEventListener('click', getExchangeRate);
});
