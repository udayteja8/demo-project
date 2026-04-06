import React from "react";

function RouteDisplay({ path }) {
  return (
    <div>
      <h2>Route:</h2>
      <ul>
        {path.map((node, index) => (
          <li key={index}>{node}</li>
        ))}
      </ul>
    </div>
  );
}

export default RouteDisplay;