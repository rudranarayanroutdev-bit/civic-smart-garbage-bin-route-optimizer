import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
// Leaflet CSS must be imported globally so map icons and controls render correctly
import 'leaflet/dist/leaflet.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
