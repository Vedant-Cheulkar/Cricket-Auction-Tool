import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuctionProvider } from './context/AuctionContext';
import AdminPanel from './pages/AdminPanel/AdminPanel';
import AuctionDisplay from './pages/AuctionDisplay/AuctionDisplay';
import Home from './pages/Home/Home';
import './App.css';

function App() {
  return (
    <AuctionProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/admin/*" element={<AdminPanel />} />
          <Route path="/display" element={<AuctionDisplay />} />
        </Routes>
      </Router>
    </AuctionProvider>
  );
}

export default App;
