import React from 'react';
import { Link } from 'react-router-dom';
import { FiMonitor, FiSettings, FiZap } from 'react-icons/fi';
import { useAuction } from '../../context/AuctionContext';
import './Home.css';

const Home = () => {
    const { connected } = useAuction();

    return (
        <div className="home">
            <div className="home-bg"></div>
            <div className="home-content">
                <div className="home-header">
                    <div className="logo-container">
                        <div className="logo-icon">🏏</div>
                        <h1 className="logo-text">GPL</h1>
                    </div>
                    <h2 className="home-title">Gharkul Premier League</h2>
                    <p className="home-subtitle">Real-Time Cricket Auction System</p>
                    <div className="connection-status">
                        <span className={`status-dot ${connected ? 'connected' : 'disconnected'}`}></span>
                        {connected ? 'Server Connected' : 'Connecting...'}
                    </div>
                </div>

                <div className="home-cards">
                    <Link to="/display" className="home-card display-card">
                        <div className="card-icon">
                            <FiMonitor size={48} />
                        </div>
                        <h3>Auction Display</h3>
                        <p>View the live auction on projector/TV</p>
                        <span className="card-badge">READ-ONLY</span>
                    </Link>

                    <Link to="/admin" className="home-card admin-card">
                        <div className="card-icon">
                            <FiSettings size={48} />
                        </div>
                        <h3>Admin Panel</h3>
                        <p>Control the auction, manage players & teams</p>
                        <span className="card-badge">ADMIN</span>
                    </Link>
                </div>

                <div className="home-features">
                    <div className="feature">
                        <FiZap className="feature-icon" />
                        <span>Real-time Updates</span>
                    </div>
                    <div className="feature">
                        <span>🎯</span>
                        <span>IPL-Style Auction</span>
                    </div>
                    <div className="feature">
                        <span>📊</span>
                        <span>Live Bidding</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Home;
