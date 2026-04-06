import React, { useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  useMapEvents,
  Popup
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// 🔷 Capture map click
function LocationSelector({ setAccident }) {
  useMapEvents({
    click(e) {
      setAccident([e.latlng.lat, e.latlng.lng]);
    }
  });
  return null;
}

function App() {
  const [accident, setAccident] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [route, setRoute] = useState([]);
  const [loading, setLoading] = useState(false);

  // 🔥 EXTRA STATES
  const [signals, setSignals] = useState([]);
  const [ambulancePos, setAmbulancePos] = useState(null);
  const [eta, setEta] = useState(null);

  // 🔷 Fetch hospitals
  const fetchHospitals = async (accident) => {
    try {
      const res = await fetch("http://127.0.0.1:5000/get-hospitals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: accident[0],
          lng: accident[1]
        })
      });

      if (!res.ok) throw new Error("Hospital API failed");

      return await res.json();
    } catch (err) {
      console.error(err);
      alert("❌ Backend not reachable");
      return [];
    }
  };

  // 🔷 Find nearest hospital
  const findNearest = (accident, hospitals) => {
    let nearest = hospitals[0];
    let minDist = Infinity;

    hospitals.forEach(h => {
      const dist = Math.sqrt(
        Math.pow(accident[0] - h.lat, 2) +
        Math.pow(accident[1] - h.lng, 2)
      );

      if (dist < minDist) {
        minDist = dist;
        nearest = h;
      }
    });

    return nearest;
  };

  // 🔷 Fetch route
  const fetchRoute = async (start, end) => {
    try {
      const res = await fetch("http://127.0.0.1:5000/get-route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start, end })
      });

      if (!res.ok) throw new Error("Route API failed");

      return await res.json();
    } catch (err) {
      console.error(err);
      return [];
    }
  };

  // 🔥 Generate signals with traffic
  const generateSignals = (route) => {
    let temp = [];

    for (let i = 10; i < route.length; i += Math.floor(Math.random() * 25 + 15)) {
      temp.push({
        id: i,
        position: route[i],
        status: "RED",
        traffic: Math.floor(Math.random() * 10)
      });
    }

    setSignals(temp);
  };

  // 🔥 ETA
  const calculateETA = (route) => {
    const speed = 40;
    const distance = route.length * 0.05;
    const time = (distance / speed) * 60;
    setEta(time.toFixed(2));
  };

  // 🔥 Smart signals
  const updateSignals = (ambulance) => {
    setSignals(prev =>
      prev.map(signal => {
        const dist = Math.sqrt(
          Math.pow(signal.position[0] - ambulance[0], 2) +
          Math.pow(signal.position[1] - ambulance[1], 2)
        );

        if (dist < 0.02) {
          return { ...signal, status: "GREEN" };
        }

        return { ...signal, status: "RED" };
      })
    );
  };

  // 🔥 Dynamic rerouting
  const moveAmbulance = (route, destination) => {
    let i = 0;

    const interval = setInterval(async () => {
      if (i < route.length) {
        const currentPos = route[i];

        setAmbulancePos(currentPos);
        updateSignals(currentPos);

        // 🔁 Reroute check
        if (i % 30 === 0 && i !== 0) {
          const heavyTraffic = signals.some(s => {
            const dist = Math.sqrt(
              Math.pow(s.position[0] - currentPos[0], 2) +
              Math.pow(s.position[1] - currentPos[1], 2)
            );
            return dist < 0.02 && s.traffic > 7;
          });

          if (heavyTraffic) {
            console.log("🔁 Rerouting...");

            const newRoute = await fetchRoute(currentPos, destination);

            if (newRoute.length > 0) {
              setRoute(newRoute);
              generateSignals(newRoute);
              calculateETA(newRoute);
              i = 0;
              return;
            }
          }
        }

        i++;
      } else {
        clearInterval(interval);
      }
    }, 500);
  };

  // 🔷 Main flow
  const handleStart = async () => {
    if (!accident) {
      alert("Select accident location");
      return;
    }

    setLoading(true);

    const hospitalData = await fetchHospitals(accident);
    setHospitals(hospitalData);

    if (hospitalData.length === 0) {
      alert("No hospitals found");
      setLoading(false);
      return;
    }

    const nearest = findNearest(accident, hospitalData);

    const routeData = await fetchRoute(
      accident,
      [nearest.lat, nearest.lng]
    );

    setRoute(routeData);
    generateSignals(routeData);
    calculateETA(routeData);
    moveAmbulance(routeData, [nearest.lat, nearest.lng]);

    setLoading(false);
  };

  // 🔷 Icons
  const getSignalIcon = (status) =>
    new L.Icon({
      iconUrl:
        status === "GREEN"
          ? "https://maps.google.com/mapfiles/ms/icons/green-dot.png"
          : "https://maps.google.com/mapfiles/ms/icons/red-dot.png",
      iconSize: [30, 30]
    });

  const ambulanceIcon = new L.Icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/2967/2967350.png",
    iconSize: [40, 40]
  });

  return (
    <div>
      <h2>🚑 Intelligent Traffic System</h2>

      {eta && <h3>⏱️ ETA: {eta} mins</h3>}

      <button onClick={handleStart} disabled={loading}>
        {loading ? "Processing..." : "Start"}
      </button>

      <MapContainer
        center={[17.3850, 78.4867]}
        zoom={13}
        style={{ height: "500px" }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        <LocationSelector setAccident={setAccident} />

        {accident && (
          <Marker position={accident}>
            <Popup>🚨 Accident</Popup>
          </Marker>
        )}

        {hospitals.map((h, i) => (
          <Marker key={i} position={[h.lat, h.lng]}>
            <Popup>{h.name}</Popup>
          </Marker>
        ))}

        {route.length > 0 && (
          <Polyline positions={route} color="blue" />
        )}

        {signals.map((s) => (
          <Marker
            key={s.id}
            position={s.position}
            icon={getSignalIcon(s.status)}
          >
            <Popup>🚦 {s.status}</Popup>
          </Marker>
        ))}

        {ambulancePos && (
          <Marker position={ambulancePos} icon={ambulanceIcon}>
            <Popup>🚑 Ambulance</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}

export default App;