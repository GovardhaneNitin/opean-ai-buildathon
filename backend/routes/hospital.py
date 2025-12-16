from flask import Blueprint, jsonify

hospital_bp = Blueprint("hospital", __name__)

@hospital_bp.route("/status", methods=["GET"])
def hospital_status():
    return jsonify({
        "ambulance_id": "AMB001",
        "eta": "7 minutes",
        "patient_status": "Critical"
    })
