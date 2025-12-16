console.log("Vehicle alert system running");

function checkAlerts() {
    fetch("http://127.0.0.1:5000/alerts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            distance: 200,
            language: "English"
        })
    })
    .then(res => res.json())
    .then(data => {
        document.getElementById("alert-box").innerText = data.alert;
    })
    .catch(err => console.error(err));
}

// Auto-poll every 4 seconds
setInterval(checkAlerts, 4000);
