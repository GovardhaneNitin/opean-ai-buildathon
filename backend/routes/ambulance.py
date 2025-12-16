from flask import Blueprint, request, jsonify

ambulance_bp = Blueprint("ambulance", __name__)

# 🔥 GLOBAL STATE (IMPORTANT)
ambulance_state = {
    "trip": {},
    "live": {}
}

@ambulance_bp.route("/trip", methods=["POST"])
def create_trip():
    data = request.json

    ambulance_state["trip"] = {
        "start": data["start"],
        "end": data["end"],
        "condition": data["condition"]
    }

    return jsonify({
        "message": "Trip created",
        "trip": ambulance_state["trip"]
    })

@ambulance_bp.route("/update", methods=["POST"])
def update_location():
    data = request.json

    ambulance_state["live"] = {
        "ambulance_id": data["ambulance_id"],
        "lat": data["lat"],
        "lng": data["lng"],
        "status": data["status"],
        "eta": data.get("eta", ""),
        "distance": data.get("distance", "")
    }

    return jsonify({"message": "Live location updated"})


@ambulance_bp.route("/live", methods=["GET"])
def get_live_data():
    return jsonify({
        **ambulance_state.get("trip", {}),
        **ambulance_state.get("live", {})
    })
