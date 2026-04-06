from flask import Flask, request, jsonify
from flask_cors import CORS
import requests

app = Flask(__name__)

# 🔥 Proper CORS (IMPORTANT)
CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)

# 🔥 Extra CORS headers (fix for browser blocking)
@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
    return response


# 🔷 Test route
@app.route("/")
def home():
    return "Backend is working"


# 🔷 Get hospitals (Overpass API)
@app.route("/get-hospitals", methods=["POST", "OPTIONS"])
def get_hospitals():
    print("✅ Hospital API HIT")

    try:
        data = request.json

        if not data:
            return jsonify([])

        lat = float(data.get("lat"))
        lon = float(data.get("lng"))

        # 🔥 Correct Overpass query
        query = f"""[out:json][timeout:25];
node["amenity"="hospital"](around:5000,{lat},{lon});
out 30;
"""
        response = requests.get(
            "https://overpass.kumi.systems/api/interpreter",
            params={"data": query},
            timeout=10
        )

        if response.status_code != 200:
            print("❌ Overpass failed:", response.status_code)
            return jsonify([])

        result = response.json()

        hospitals = []
        for el in result.get("elements", []):
            hospitals.append({
                "lat": el.get("lat"),
                "lng": el.get("lon"),
                "name": el.get("tags", {}).get("name", "Hospital")
            })

        print(f"🏥 Hospitals found: {len(hospitals)}")

        return jsonify(hospitals)

    except Exception as e:
        print("❌ ERROR in get-hospitals:", e)
        return jsonify([])


# 🔷 Get route (OSRM)
@app.route("/get-route", methods=["POST", "OPTIONS"])
def get_route():
    print("✅ Route API HIT")

    try:
        data = request.json

        if not data:
            return jsonify([])

        start = data.get("start")
        end = data.get("end")

        if not start or not end:
            return jsonify([])

        url = f"https://router.project-osrm.org/route/v1/driving/{start[1]},{start[0]};{end[1]},{end[0]}?overview=full&geometries=geojson"

        response = requests.get(url, timeout=10)

        if response.status_code != 200:
            print("❌ OSRM failed:", response.status_code)
            return jsonify([])

        res = response.json()

        if "routes" not in res or len(res["routes"]) == 0:
            print("❌ No route found")
            return jsonify([])

        coords = [
            [c[1], c[0]] for c in res["routes"][0]["geometry"]["coordinates"]
        ]

        print("🛣️ Route points:", len(coords))

        return jsonify(coords)

    except Exception as e:
        print("❌ ERROR in get-route:", e)
        return jsonify([])


# 🔷 Run server
if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)