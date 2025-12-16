console.log("Hospital dashboard loaded");

function fetchLiveData() {
    fetch("http://127.0.0.1:5000/ambulance/live")
        .then(res => res.json())
        .then(data => {
            if (!data || Object.keys(data).length === 0) return;

            document.getElementById("lat").innerText =
                data.lat ? data.lat.toFixed(5) : "--";

            document.getElementById("lng").innerText =
                data.lng ? data.lng.toFixed(5) : "--";

            document.getElementById("condition").innerText =
                data.condition || "--";

           document.getElementById("eta").innerText =
    data.eta || "--";

document.getElementById("distance").innerText =
    data.distance || "--";


            const statusEl = document.getElementById("status");
            statusEl.innerText = data.status || "--";

            statusEl.className = "status-badge " +
                (data.status === "CRITICAL"
                    ? "status-critical"
                    : "status-on");
        })
        .catch(err => console.error(err));
}

// initial load
fetchLiveData();

// auto refresh
setInterval(fetchLiveData, 2000);
