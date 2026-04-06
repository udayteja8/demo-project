import React from "react";

function AmbulanceControl({ onStart }) {
  return (
    <div>
      <button onClick={onStart}>🚑 Start Ambulance</button>
    </div>
  );
}

export default AmbulanceControl;    