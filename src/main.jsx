import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Register relative offline Service Worker (compatible with GitHub Pages subpaths)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .catch((err) => {
        console.warn('Service Worker registration skipped:', err);
      });
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
