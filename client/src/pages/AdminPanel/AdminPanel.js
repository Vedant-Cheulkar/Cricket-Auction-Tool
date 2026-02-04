import React from 'react';
import { Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import { FiHome, FiUsers, FiUserCheck, FiPlay, FiArrowLeft } from 'react-icons/fi';
import { useAuction } from '../../context/AuctionContext';
import PlayerManagement from './PlayerManagement';
import TeamManagement from './TeamManagement';
import AuctionControl from './AuctionControl';
import Dashboard from './Dashboard';
import './AdminPanel.css';

const AdminPanel = () => {
    const { connected, auctionState } = useAuction();
    const navigate = useNavigate();

    return (
        <div className="admin-panel">
            <aside className="admin-sidebar">
                <div className="sidebar-header">
                    <button className="back-btn" onClick={() => navigate('/')}>
                        <FiArrowLeft />
                    </button>
                    <div className="sidebar-logo">
                        <span>🏏</span>
                        <span>GPL Admin</span>
                    </div>
                </div>

                <nav className="sidebar-nav">
                    <NavLink to="/admin" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <FiHome />
                        <span>Dashboard</span>
                    </NavLink>
                    <NavLink to="/admin/players" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <FiUsers />
                        <span>Players</span>
                    </NavLink>
                    <NavLink to="/admin/teams" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <FiUserCheck />
                        <span>Teams</span>
                    </NavLink>
                    <NavLink to="/admin/auction" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <FiPlay />
                        <span>Auction Control</span>
                        {auctionState?.auctionStatus === 'live' && (
                            <span className="live-indicator">LIVE</span>
                        )}
                    </NavLink>
                </nav>

                <div className="sidebar-footer">
                    <div className="connection-indicator">
                        <span className={`status-dot ${connected ? 'connected' : 'disconnected'}`}></span>
                        <span>{connected ? 'Connected' : 'Disconnected'}</span>
                    </div>
                </div>
            </aside>

            <main className="admin-main">
                <Routes>
                    <Route index element={<Dashboard />} />
                    <Route path="players" element={<PlayerManagement />} />
                    <Route path="teams" element={<TeamManagement />} />
                    <Route path="auction" element={<AuctionControl />} />
                </Routes>
            </main>
        </div>
    );
};

export default AdminPanel;
