// Weather App JS
import API_KEY from './config.js';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/';
const GEO_URL = 'https://api.openweathermap.org/geo/1.0/direct';
const ICON_URL = 'https://openweathermap.org/img/wn/';


let units = 'metric';
let hourlyChart = null;

function formatDate(dt, options = {}) {
    return new Date(dt * 1000).toLocaleString('en-US', options);
}

function setCurrentWeather(data, city, country) {
    document.getElementById('cityName').textContent = `${city}, ${country}`;
    document.getElementById('currentDateTime').textContent = formatDate(data.dt, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    document.getElementById('currentTemp').textContent = `${Math.round(data.main.temp)}°${units === 'metric' ? 'C' : 'F'}`;
    document.getElementById('weatherDesc').textContent = `${data.weather[0].description.charAt(0).toUpperCase() + data.weather[0].description.slice(1)}`;
    document.getElementById('weatherIcon').src = `${ICON_URL}${data.weather[0].icon}@2x.png`;
    document.getElementById('weatherIcon').alt = data.weather[0].main;
    // Keep icons in info labels
    document.getElementById('wind').innerHTML = `<i class="bi bi-wind"></i> ${data.wind.speed}${units === 'metric' ? 'm/s' : 'mph'} ${['N','NE','E','SE','S','SW','W','NW'][Math.round(data.wind.deg/45)%8]}`;
    document.getElementById('pressure').innerHTML = `<i class="bi bi-speedometer2"></i> ${data.main.pressure}hPa`;
    document.getElementById('humidity').innerHTML = `<i class="bi bi-droplet"></i> Humidity: ${data.main.humidity}%`;
    document.getElementById('dewPoint').innerHTML = `<i class="bi bi-thermometer"></i> Dew point: ${(data.main.temp - ((100 - data.main.humidity)/5)).toFixed(2)}°${units === 'metric' ? 'C' : 'F'}`;
    document.getElementById('visibility').innerHTML = `<i class="bi bi-eye"></i> Visibility: ${(data.visibility/1000).toFixed(1)}km`;
}


function setHourlyForecast(list) {
    // Prepare data for the next 8 time slots
    const hours = list.slice(0, 8).map(hour => formatDate(hour.dt, { hour: '2-digit' }));
    const temps = list.slice(0, 8).map(hour => Math.round(hour.main.temp));
    const icons = list.slice(0, 8).map(hour => hour.weather[0].icon);
    const descriptions = list.slice(0, 8).map(hour => hour.weather[0].main);

    // Draw Chart.js line graph
    const ctx = document.getElementById('hourlyForecastChart').getContext('2d');
    if (hourlyChart) hourlyChart.destroy();
    hourlyChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: hours,
            datasets: [{
                label: 'Temperature',
                data: temps,
                borderColor: '#ff6b57',
                backgroundColor: 'rgba(255,107,87,0.08)',
                fill: true,
                tension: 0.4,
                pointRadius: 5,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#ff6b57',
                pointHoverRadius: 7,
            }]
        },
        options: {
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        title: (items) => `Hour: ${items[0].label}`,
                        label: (item) => `Temp: ${item.parsed.y}°${units === 'metric' ? 'C' : 'F'}`
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    title: { display: false }
                },
                y: {
                    grid: { color: '#f0f0f0' },
                    beginAtZero: false,
                    title: { display: false },
                    ticks: {
                        callback: function(value) { return value + '°'; }
                    }
                }
            }
        }
    });
}

function setDailyForecast(list) {
    const dailyDiv = document.getElementById('dailyForecast');
    dailyDiv.innerHTML = '';
    // Group by day
    let days = {};
    list.forEach(item => {
        const day = formatDate(item.dt, { weekday: 'short', month: 'short', day: 'numeric' });
        if (!days[day]) days[day] = [];
        days[day].push(item);
    });
    let count = 0;
    for (let day in days) {
        if (count++ >= 8) break;
        const dayItems = days[day];
        const temps = dayItems.map(i => i.main.temp);
        const min = Math.round(Math.min(...temps));
        const max = Math.round(Math.max(...temps));
        const icon = dayItems[0].weather[0].icon;
        const desc = dayItems[0].weather[0].main;
        const el = document.createElement('div');
        el.innerHTML = `
            <span>${day}</span>
            <span><img src="${ICON_URL}${icon}.png" width="32"> ${max} / ${min}°</span>
            <span style="font-size:14px;">${desc}</span>
        `;
        dailyDiv.appendChild(el);
    }
}

function fetchWeather(city) {
    fetch(`${GEO_URL}?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}`)
        .then(res => res.json())
        .then(geo => {
            if (!geo[0]) throw new Error('City not found');
            const { lat, lon, country, name } = geo[0];
            // Get current weather
            fetch(`${BASE_URL}weather?lat=${lat}&lon=${lon}&units=${units}&appid=${API_KEY}`)
                .then(res => res.json())
                .then(data => setCurrentWeather(data, name, country));
            // Get forecast
            fetch(`${BASE_URL}forecast?lat=${lat}&lon=${lon}&units=${units}&appid=${API_KEY}`)
                .then(res => res.json())
                .then(data => {
                    setHourlyForecast(data.list);
                    setDailyForecast(data.list);
                });
        })
        .catch(err => {
            alert('Error: ' + err.message);
        });
}

document.getElementById('searchBtn').addEventListener('click', () => {
    const city = document.getElementById('searchCity').value.trim();
    if (city) fetchWeather(city);
});
document.getElementById('searchCity').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
        const city = document.getElementById('searchCity').value.trim();
        if (city) fetchWeather(city);
    }
});
document.getElementById('toggleMetric').addEventListener('click', () => {
    units = 'metric';
    const city = document.getElementById('cityName').textContent.split(',')[0];
    if (city && city !== 'City') fetchWeather(city);
});
document.getElementById('toggleImperial').addEventListener('click', () => {
    units = 'imperial';
    const city = document.getElementById('cityName').textContent.split(',')[0];
    if (city && city !== 'City') fetchWeather(city);
});

// Default city
fetchWeather('Manila');
