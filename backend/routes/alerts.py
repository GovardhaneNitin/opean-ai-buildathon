from flask import Blueprint, request, jsonify
import math

alerts_bp = Blueprint("alerts", __name__)

# Simulated nearby vehicles
vehicles = [
    {"id": "V1", "lat": 18.5215, "lng": 73.8575},
    {"id": "V2", "lat": 18.5235, "lng": 73.8595},
    {"id": "V3", "lat": 18.5255, "lng": 73.8615}
]

def distance(a, b, c, d):
    return math.sqrt((a - c)**2 + (b - d)**2)

@alerts_bp.route("/nearby", methods=["POST"])
def get_nearby_vehicles():
    data = request.json
    amb_lat = data["lat"]
    amb_lng = data["lng"]

    nearby = []
    for v in vehicles:
        if distance(amb_lat, amb_lng, v["lat"], v["lng"]) < 0.003:
            nearby.append(v)

    return jsonify(nearby)

import os
import google.generativeai as genai
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
model = genai.GenerativeModel("gemini-1.5-flash")
@alerts_bp.route("/generate", methods=["POST"])
@alerts_bp.route("/generate", methods=["POST"])
def generate_alert():
    data = request.json

    # ✅ Correct extraction of values
    distance_m = data.get("distance", 200)
    lane = data.get("lane", "right")
    vehicle_type = data.get("vehicle_type", "car")
    language = data.get("language", "English")

    prompt = f"""
    You are an intelligent traffic assistant.

    Context:
    - Ambulance distance: {distance_m} meters
    - Vehicle lane: {lane}
    - Vehicle type: {vehicle_type}

    Generate a short, polite, human-like instruction in {language}
    telling the driver how to give way to the ambulance.
    Keep it under 15 words.
    """

    try:
        response = model.generate_content(prompt)
        alert_text = response.text.strip()
        source = "gemini"

    except Exception as e:
        # 🔁 Fallback (never break demo)
        if language.lower() == "hindi":
            alert_text = "कृपया बाईं ओर जाएं, एम्बुलेंस आ रही है।"
        else:
            alert_text = "Please move to the left, ambulance approaching."

        source = "fallback"

    return jsonify({
        "alert": alert_text,
        "source": source
    })
