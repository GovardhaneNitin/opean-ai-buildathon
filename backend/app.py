from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv
load_dotenv()

from routes.ambulance import ambulance_bp
from routes.traffic import traffic_bp
from routes.alerts import alerts_bp
from routes.hospital import hospital_bp

app = Flask(__name__)
CORS(app)

# Register Blueprints
app.register_blueprint(ambulance_bp, url_prefix="/ambulance")
app.register_blueprint(traffic_bp, url_prefix="/traffic")
app.register_blueprint(alerts_bp, url_prefix="/alerts")
app.register_blueprint(hospital_bp, url_prefix="/hospital")

@app.route("/")
def home():
    return {
        "project": "Suraksha-Path",
        "status": "Backend running successfully"
    }

if __name__ == "__main__":
    app.run(debug=True)
