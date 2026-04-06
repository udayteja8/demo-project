import React from "react";

function SignalDisplay({ signals }) {
  return (
    <div>
      <h2>Signals:</h2>
      <ul>
        {Object.keys(signals).map((node) => (
          <li key={node}>
            {node} - {signals[node]}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default SignalDisplay;