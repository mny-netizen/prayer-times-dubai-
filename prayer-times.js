// Prayer Times using Netlify Serverless Function (like curl)
let prayerTimesData = {};
let currentPrayerIndex = -1;
let nextPrayerIndex = -1;

// Update current time display
function updateCurrentTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit',
        hour12: false 
    });
    document.getElementById('currentTime').textContent = timeString;
    
    if (Object.keys(prayerTimesData).length > 0) {
        updateNextPrayer();
    }
}

// Update date display
function updateDateDisplay() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateString = now.toLocaleDateString('en-US', options);
    document.getElementById('dateDisplay').textContent = `${dateString} • Dubai, UAE`;
}

// Parse time string to minutes
function timeToMinutes(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
}

// Get current time in minutes
function getCurrentMinutes() {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
}

// Find current and next prayer
function findCurrentAndNextPrayer() {
    const currentMinutes = getCurrentMinutes();
    const prayers = Object.entries(prayerTimesData);
    
    currentPrayerIndex = -1;
    nextPrayerIndex = 0;
    
    for (let i = 0; i < prayers.length; i++) {
        const prayerMinutes = timeToMinutes(prayers[i][1]);
        
        if (currentMinutes >= prayerMinutes) {
            currentPrayerIndex = i;
        }
        
        if (currentMinutes < prayerMinutes && nextPrayerIndex === 0) {
            nextPrayerIndex = i;
            break;
        }
    }
    
    if (currentPrayerIndex === prayers.length - 1) {
        nextPrayerIndex = 0;
    } else if (nextPrayerIndex === 0 && currentMinutes >= timeToMinutes(prayers[prayers.length - 1][1])) {
        nextPrayerIndex = 0;
    }
}

// Update next prayer countdown
function updateNextPrayer() {
    findCurrentAndNextPrayer();
    
    const prayers = Object.entries(prayerTimesData);
    if (prayers.length === 0) return;
    
    const nextPrayer = prayers[nextPrayerIndex];
    const nextPrayerMinutes = timeToMinutes(nextPrayer[1]);
    const currentMinutes = getCurrentMinutes();
    
    let minutesUntil = nextPrayerMinutes - currentMinutes;
    
    if (minutesUntil < 0) {
        minutesUntil += 24 * 60;
    }
    
    const hours = Math.floor(minutesUntil / 60);
    const minutes = minutesUntil % 60;
    
    const countdownElement = document.getElementById('countdown');
    if (countdownElement) {
        countdownElement.textContent = `${nextPrayer[0]} in ${hours}h ${minutes}m`;
    }
    
    document.getElementById('nextPrayerInfo').style.display = 'block';
}

// Display prayer times
function displayPrayerTimes(times) {
    prayerTimesData = times;
    findCurrentAndNextPrayer();
    
    const container = document.getElementById('prayerTimesContainer');
    container.innerHTML = '<div class="prayer-times"></div>';
    
    const prayerTimesDiv = container.querySelector('.prayer-times');
    const prayers = Object.entries(times);
    
    prayers.forEach(([name, time], index) => {
        const prayerDiv = document.createElement('div');
        prayerDiv.className = 'prayer-time';
        
        if (index === currentPrayerIndex) {
            prayerDiv.classList.add('current');
        }
        if (index === nextPrayerIndex) {
            prayerDiv.classList.add('next');
        }
        
        prayerDiv.innerHTML = `
            <span class="prayer-name">${name}</span>
            <span class="prayer-time-value">${time}</span>
        `;
        
        prayerTimesDiv.appendChild(prayerDiv);
    });
    
    updateNextPrayer();
}

// Fetch prayer times from our serverless function
async function fetchPrayerTimes() {
    const loadingDiv = document.getElementById('prayerTimesContainer');
    loadingDiv.innerHTML = '<div class="loading">Namaz vakitleri yükleniyor...</div>';
    
    console.log('Fetching prayer times...');
    
    try {
        // Call our Netlify function (acts like curl from server-side)
        const response = await fetch('/.netlify/functions/get-prayer-times?cityID=18236');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Response:', data);
        
        if (data.success && Object.keys(data.times).length > 0) {
            console.log('Successfully loaded prayer times:', data.times);
            displayPrayerTimes(data.times);
        } else {
            throw new Error('No prayer times in response');
        }
        
    } catch (error) {
        console.error('Error fetching prayer times:', error);
        
        // Use fallback times with Turkish names
        console.warn('Using fallback times');
        const fallbackTimes = {
            'İmsâk': '05:28',
            'Güneş': '06:54',
            'Öğle': '12:42',
            'İkindi': '15:52',
            'Akşam': '18:13',
            'Yatsı': '19:29'
        };
        
        displayPrayerTimes(fallbackTimes);
        
        // Show a note that we're using fallback
        const note = document.createElement('div');
        note.className = 'info-note';
        note.textContent = '📡 Sunucuya bağlanılamadı, önbellek kullanılıyor.';
        document.querySelector('.container').appendChild(note);
    }
}

// Initialize
function init() {
    console.log('Initializing prayer times app...');
    updateDateDisplay();
    updateCurrentTime();
    fetchPrayerTimes();
    
    // Update current time every second
    setInterval(updateCurrentTime, 1000);
    
    // Refresh prayer times every hour
    setInterval(fetchPrayerTimes, 3600000);
    
    // Update date at midnight
    setInterval(() => {
        const now = new Date();
        if (now.getHours() === 0 && now.getMinutes() === 0) {
            updateDateDisplay();
            fetchPrayerTimes();
        }
    }, 60000);
}

// Start when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
