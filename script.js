const WAQI_TOKEN = "74e53ef1a18b92b83712c1ad5498a2cd7815fb8b";
let chartinstance = null;

const cityInput   = document.getElementById("city-input");
const checkBtn    = document.getElementById("check-btn");
const loader      = document.getElementById("loader");
const statusEl    = document.getElementById("status");
const resultCard  = document.getElementById("result-card");
const cityTitle   = document.getElementById("city-title");
const aqiValueEl  = document.getElementById("aqi-value");
const aqiMeaningEl = document.getElementById("aqi-meaning");
const timeEl      = document.getElementById("time");

function setLoading(isLoading, msg = "") {
    loader.style.display = isLoading ? "inline-block" : "none";
    statusEl.textContent = msg;
    statusEl.classList.remove("error");
}

function setError(msg) {
    loader.style.display = "none";
    statusEl.textContent = msg;
    statusEl.classList.add("error");
}

function aqiMeaningExact(aqi) {
    if (aqi <= 50)   return "Good – Air Quality is Clean 👍";
    if (aqi <= 100)  return "Satisfactory – Air Quality is Acceptable 🙂";
    if (aqi <= 200)  return "Moderate – Sensitive individuals should take care 😐";
    if (aqi <= 300)  return "Poor – Wearing a mask is recommended 😷";
    if (aqi <= 400)  return "Very Poor – Health risk is Extremely High😣";
    return "Severe – Avoid outdoor activities ⚠️";
}

async function getExactAQI(city) {
    const url = `https://api.waqi.info/feed/${encodeURIComponent(city)}/?token=${WAQI_TOKEN}`;
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error("HTTP error: " + res.status);
    }
    const data = await res.json();
    if (data.status !== "ok") {
        throw new Error("API error: " + data.data);
    }
    return data.data;
}

async function handleCheck() {
    const city = cityInput.value.trim();
    if (!city) {
        setError("Pehle city ka naam daalo 🙂");
        return;
    }

    try {
        setLoading(true, "Fetching exact AQI…");

        const data = await getExactAQI(city);
        const aqi = data.aqi;
        const time = data.time && data.time.s ? data.time.s : "";
        const cityName = data.city && data.city.name ? data.city.name : city;

        resultCard.style.display = "block";
        cityTitle.textContent = cityName;
        aqiValueEl.textContent = aqi;
        aqiMeaningEl.textContent = aqiMeaningExact(aqi);
        timeEl.textContent = time ? `Last update: ${time}` : "";

        storeAQIData(cityName, aqi);
        showChart();


        setLoading(false, "Done ✅");
    } catch (err) {
        console.error(err);
        resultCard.style.display = "none";
        setError(err.message || "Kuch galat ho gaya, baad me try karo.");
    }
}

checkBtn.addEventListener("click", handleCheck);
cityInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        handleCheck();
    }
});
function storeAQIData(city, aqi) {
  let history = JSON.parse(localStorage.getItem("aqiHistory")) || [];

  history.push({
    city: city,
    aqi: aqi,
    time: new Date().toLocaleString()
  });

  localStorage.setItem("aqiHistory", JSON.stringify(history));
}
function showChart() {
  let data = JSON.parse(localStorage.getItem("aqiHistory")) || [];

  const labels = data.map(d => d.city);
  const values = data.map(d => d.aqi);

  const ctx = document.getElementById("aqiChart");

  // OLD CHART DESTROY
  if (chartinstance) {
 chartinstance.destroy();
  }

  chartinstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [{
        label: "AQI Level",
        data: values
      }]
    }
  });
}




function downloadCSV() {
  let data = JSON.parse(localStorage.getItem("aqiHistory")) || [];

  if (data.length === 0) {
    alert("No data to download!");
    return;
  }

  let csv = "City,AQI,Time\n";

  data.forEach(row => {
    csv += `${row.city},${row.aqi},${row.time}\n`;
  });

  const blob = new Blob([csv], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "aqi_data.csv";
  a.click();
}
function clearData() {
  localStorage.removeItem("aqiHistory");
  alert("Data Cleared!");
  location.reload(); 
}
