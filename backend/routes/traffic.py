from flask import Blueprint, request, jsonify
import math

traffic_bp = Blueprint("traffic", __name__)

# Simulated traffic signals (will align with route)
traffic_signals = [
    {"id": "S1", "lat": 18.5215, "lng": 73.8578, "state": "RED"},
    {"id": "S2", "lat": 18.5232, "lng": 73.8596, "state": "RED"},
    {"id": "S3", "lat": 18.5250, "lng": 73.8613, "state": "RED"},
]

def distance(lat1, lng1, lat2, lng2):
    return math.sqrt((lat1 - lat2)**2 + (lng1 - lng2)**2)

@traffic_bp.route("/signals", methods=["GET"])
def get_signals():
    return jsonify(traffic_signals)

@traffic_bp.route("/update", methods=["POST"])
def update_signals():
    data = request.json
    amb_lat = data["lat"]
    amb_lng = data["lng"]

    for signal in traffic_signals:
        d = distance(amb_lat, amb_lng, signal["lat"], signal["lng"])
        if d < 0.002:
            signal["state"] = "GREEN"
        else:
            signal["state"] = "RED"

    return jsonify({"signals": traffic_signals})
