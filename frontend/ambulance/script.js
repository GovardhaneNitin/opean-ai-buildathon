/* ===============================
   GLOBAL VARIABLES
================================ */
let map;
let directionsService;
let directionsResult = null;
let totalRouteDistanceKm = 0;

let directionsRendererList = [];
let routesData = [];
let selectedRouteIndex = null;
let selectedRoutePath = [];

let junctionSignals = [];

let selectedDistanceText = "";
let selectedDurationText = "";
let totalRouteSteps = 0;

let ambulanceMarker = null;
let moveIndex = 0;
let moveInterval = null;

/* ===============================
   MAP INIT
================================ */
window.initMap = function () {
    map = new google.maps.Map(document.getElementById("map"), {
        zoom: 13,
        center: { lat: 18.5204, lng: 73.8567 }
    });

    directionsService = new google.maps.DirectionsService();
    initAutocomplete();
};

/* ===============================
   AUTOCOMPLETE
================================ */
function initAutocomplete() {
    const startInput = document.getElementById("start");
    const endInput = document.getElementById("end");

    const startAutocomplete = new google.maps.places.Autocomplete(startInput, {
        fields: ["formatted_address"],
        types: ["geocode"]
    });

    const endAutocomplete = new google.maps.places.Autocomplete(endInput, {
        fields: ["formatted_address"],
        types: ["hospital"]
    });

    startAutocomplete.bindTo("bounds", map);
    endAutocomplete.bindTo("bounds", map);
}

/* ===============================
   SUBMIT TRIP
================================ */
function submitTrip() {
    const start = document.getElementById("start").value;
    const end = document.getElementById("end").value;
    const condition = document.getElementById("condition").value;

    if (!start || !end || !condition) {
        alert("Please fill all fields");
        return;
    }

    fetch("http://127.0.0.1:5000/ambulance/trip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start, end, condition })
    });

    fetchRoutes(start, end);
}

/* ===============================
   FETCH ROUTES
================================ */
function fetchRoutes(start, end) {
    clearRoutes();

    directionsService.route({
        origin: start,
        destination: end,
        travelMode: google.maps.TravelMode.DRIVING,
        provideRouteAlternatives: true
    }, (result, status) => {
        if (status !== "OK") {
            alert("Unable to fetch routes");
            return;
        }

        directionsResult = result;
        routesData = result.routes;
        document.getElementById("route-options").innerHTML = "";

        routesData.forEach((route, index) => {
            const renderer = new google.maps.DirectionsRenderer({
                map,
                directions: directionsResult,
                routeIndex: index,
                polylineOptions: {
                    strokeColor: getColor(index),
                    strokeWeight: 5
                }
            });

            directionsRendererList.push(renderer);

            const btn = document.createElement("button");
            btn.innerText = `Select Route ${index + 1} (${route.legs[0].distance.text}, ${route.legs[0].duration.text})`;
            btn.onclick = () => selectRoute(index);
            document.getElementById("route-options").appendChild(btn);
        });
    });
}

/* ===============================
   SELECT ROUTE
================================ */
function selectRoute(index) {
    selectedRouteIndex = index;
    selectedRoutePath = routesData[index].overview_path;
// Calculate total route distance once
totalRouteDistanceKm = 0;
for (let i = 0; i < selectedRoutePath.length - 1; i++) {
    totalRouteDistanceKm += haversineDistance(
        selectedRoutePath[i].lat(),
        selectedRoutePath[i].lng(),
        selectedRoutePath[i + 1].lat(),
        selectedRoutePath[i + 1].lng()
    );
}

    selectedDistanceText = routesData[index].legs[0].distance.text;
    selectedDurationText = routesData[index].legs[0].duration.text;
    totalRouteSteps = selectedRoutePath.length;

    document.getElementById("distanceText").innerText =
        "Distance: " + selectedDistanceText;
    document.getElementById("etaText").innerText =
        "ETA: " + selectedDurationText;

    directionsRendererList.forEach(r => r.setMap(null));
    directionsRendererList = [];

    routesData.forEach((_, i) => {
        directionsRendererList.push(
            new google.maps.DirectionsRenderer({
                map,
                directions: directionsResult,
                routeIndex: i,
                polylineOptions: {
                    strokeColor: i === selectedRouteIndex ? "#00FF00" : "#B0B0B0",
                    strokeWeight: i === selectedRouteIndex ? 8 : 4
                }
            })
        );
    });

    placeJunctionSignals();
}

/* ===============================
   START AMBULANCE
================================ */
function startAmbulance() {
    if (!selectedRoutePath.length) {
        alert("Please select a route first");
        return;
    }

    directionsRendererList.forEach((r, i) => {
        if (i !== selectedRouteIndex) r.setMap(null);
    });

    ambulanceMarker = new google.maps.Marker({
        position: selectedRoutePath[0],
        map,
        icon: {
            url: "assets/ambulance.png",
            scaledSize: new google.maps.Size(40, 40)
        }
    });

    moveIndex = 0;
    moveInterval = setInterval(moveAmbulance, 2000);
}

/* ===============================
   MOVE AMBULANCE
================================ */
function moveAmbulance() {
    if (moveIndex >= totalRouteSteps) {
        clearInterval(moveInterval);
        return;
    }

    const pos = selectedRoutePath[moveIndex];
    ambulanceMarker.setPosition(pos);
    map.panTo(pos);

    updateJunctionSignals(moveIndex);
    updateETA();
    updateDistance();

    sendLiveLocation(pos.lat(), pos.lng());

    moveIndex++;
}
function updateDistance() {
    const remainingKm = calculateRemainingDistance();

    document.getElementById("distanceText").innerText =
        "Distance: " + remainingKm.toFixed(2) + " km";
}

/* ===============================
   ETA UPDATE
================================ */
function updateETA() {
    const totalMinutes = parseInt(selectedDurationText);
    if (isNaN(totalMinutes)) return;

    const remaining =
        Math.max(1, Math.ceil(totalMinutes * (1 - moveIndex / totalRouteSteps)));

    document.getElementById("etaText").innerText =
        "ETA: " + remaining + " mins";
}

/* ===============================
   JUNCTION LOGIC
================================ */
function toVector(p1, p2) {
    return { x: p2.lng() - p1.lng(), y: p2.lat() - p1.lat() };
}

function vectorAngle(v1, v2) {
    const dot = v1.x * v2.x + v1.y * v2.y;
    const mag = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y);
    return Math.acos(dot / mag) * (180 / Math.PI);
}

function detectJunctions(path) {
    const junctions = [];
    for (let i = 1; i < path.length - 1; i++) {
        if (vectorAngle(toVector(path[i - 1], path[i]), toVector(path[i], path[i + 1])) > 30) {
            junctions.push({ index: i, lat: path[i].lat(), lng: path[i].lng() });
        }
    }
    return junctions;
}

function placeJunctionSignals() {
    junctionSignals.forEach(j => {
        j.main.setMap(null);
        j.side.setMap(null);
    });
    junctionSignals = [];

    detectJunctions(selectedRoutePath).forEach(j => {
        junctionSignals.push({
            index: j.index,
            main: new google.maps.Marker({
                position: j,
                map,
                icon: getSignalIcon("RED")
            }),
            side: new google.maps.Marker({
                position: { lat: j.lat + 0.0003, lng: j.lng + 0.0003 },
                map,
                icon: getSignalIcon("RED")
            })
        });
    });
}

function updateJunctionSignals(idx) {
    junctionSignals.forEach(j => {
        const active = Math.abs(j.index - idx) < 3;
        j.main.setIcon(getSignalIcon(active ? "GREEN" : "RED"));
        j.side.setIcon(getSignalIcon("RED"));
    });
}

/* ===============================
   BACKEND UPDATE
================================ */
function sendLiveLocation(lat, lng) {
    const remainingKm = calculateRemainingDistance();

    fetch("http://127.0.0.1:5000/ambulance/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            ambulance_id: "AMB001",
            lat: lat,
            lng: lng,
            status: "ON_ROUTE",
            eta: document.getElementById("etaText").innerText.replace("ETA: ", ""),
            distance: remainingKm.toFixed(2) + " km"
        })
    });
}


/* ===============================
   UTIL
================================ */
function clearRoutes() {
    directionsRendererList.forEach(r => r.setMap(null));
    directionsRendererList = [];
    routesData = [];
    selectedRoutePath = [];
    selectedRouteIndex = null;
}

function getColor(i) {
    return ["#1E90FF", "#FF8C00", "#8A2BE2"][i % 3];
}

function getSignalIcon(state) {
    return state === "GREEN"
        ? "http://maps.google.com/mapfiles/ms/icons/green-dot.png"
        : "http://maps.google.com/mapfiles/ms/icons/red-dot.png";
}


function haversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) ** 2;

    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function calculateRemainingDistance() {
    let distance = 0;

    for (let i = moveIndex; i < selectedRoutePath.length - 1; i++) {
        const p1 = selectedRoutePath[i];
        const p2 = selectedRoutePath[i + 1];
        distance += haversineDistance(
            p1.lat(), p1.lng(),
            p2.lat(), p2.lng()
        );
    }

    return distance;
}
