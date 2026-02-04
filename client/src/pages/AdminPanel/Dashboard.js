import React from 'react';
import { Link } from 'react-router-dom';
import { FiUsers, FiUserCheck, FiDollarSign, FiClock, FiPlay } from 'react-icons/fi';
import { useAuction } from '../../context/AuctionContext';

const Dashboard = () => {
    const { players, teams, auctionState, soldPlayers } = useAuction();

    const upcomingPlayers = players.filter(p => p.status === 'upcoming').length;
    const unsoldPlayers = players.filter(p => p.status === 'unsold').length;
    const totalSpent = soldPlayers.reduce((sum, p) => sum + (p.soldPrice || p.currentBid || 0), 0);

    const formatPrice = (price) => {
        if (price >= 10000000) return `₹${(price / 10000000).toFixed(2)} Cr`;
        if (price >= 100000) return `₹${(price / 100000).toFixed(2)} L`;
        return `₹${price.toLocaleString()}`;
    };

    return (
        <div className="dashboard">
            <div className="page-header">
                <h1 className="page-title">Dashboard</h1>
                <div className="page-actions">
                    <Link to="/admin/auction" className="btn btn-primary btn-lg">
                        <FiPlay /> Open Auction Control
                    </Link>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon players">
                        <FiUsers />
                    </div>
                    <div className="stat-content">
                        <h3>{players.length}</h3>
                        <p>Total Players</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon teams">
                        <FiUserCheck />
                    </div>
                    <div className="stat-content">
                        <h3>{teams.length}</h3>
                        <p>Teams</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon sold">
                        <FiDollarSign />
                    </div>
                    <div className="stat-content">
                        <h3>{soldPlayers.length}</h3>
                        <p>Players Sold</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon pending">
                        <FiClock />
                    </div>
                    <div className="stat-content">
                        <h3>{upcomingPlayers}</h3>
                        <p>Upcoming</p>
                    </div>
                </div>
            </div>

            <div className="dashboard-grid">
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Auction Status</h3>
                        <span className={`badge badge-${auctionState?.auctionStatus || 'idle'}`}>
                            {auctionState?.auctionStatus?.toUpperCase() || 'IDLE'}
                        </span>
                    </div>
                    <div className="auction-summary">
                        <div className="summary-row">
                            <span>Total Spent</span>
                            <span className="price">{formatPrice(totalSpent)}</span>
                        </div>
                        <div className="summary-row">
                            <span>Players Sold</span>
                            <span>{soldPlayers.length} / {players.length}</span>
                        </div>
                        <div className="summary-row">
                            <span>Unsold Players</span>
                            <span>{unsoldPlayers}</span>
                        </div>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Team Purse Overview</h3>
                    </div>
                    <div className="team-purses">
                        {teams.map(team => (
                            <div key={team._id} className="purse-row">
                                <div className="purse-info">
                                    <span className="team-name">{team.name}</span>
                                    <span className="player-count">{team.players?.length || 0} players</span>
                                </div>
                                <div className="purse-bar-container">
                                    <div
                                        className="purse-bar"
                                        style={{ width: `${(team.purse / team.initialPurse) * 100}%` }}
                                    ></div>
                                </div>
                                <span className="purse-amount">{formatPrice(team.purse)}</span>
                            </div>
                        ))}
                        {teams.length === 0 && (
                            <p className="empty-message">No teams created yet</p>
                        )}
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Recent Sales</h3>
                    </div>
                    <div className="recent-sales">
                        {soldPlayers.slice(0, 5).map((player, index) => (
                            <div key={player._id} className="sale-row animate-slide-in" style={{ animationDelay: `${index * 0.1}s` }}>
                                <div className="sale-player">
                                    <span className="player-name">{player.name}</span>
                                    <span className="player-role">{player.role}</span>
                                </div>
                                <div className="sale-details">
                                    <span className="team-name">{player.soldToTeam?.name || 'Unknown'}</span>
                                    <span className="price">{formatPrice(player.soldPrice || player.currentBid)}</span>
                                </div>
                            </div>
                        ))}
                        {soldPlayers.length === 0 && (
                            <p className="empty-message">No players sold yet</p>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
        .dashboard-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: var(--spacing-lg);
        }

        .auction-summary, .team-purses, .recent-sales {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-md);
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-sm) 0;
          border-bottom: 1px solid var(--border-color);
        }

        .purse-row {
          display: flex;
          align-items: center;
          gap: var(--spacing-md);
        }

        .purse-info {
          min-width: 120px;
        }

        .purse-info .team-name {
          display: block;
          font-weight: 600;
        }

        .purse-info .player-count {
          font-size: 12px;
          color: var(--text-secondary);
        }

        .purse-bar-container {
          flex: 1;
          height: 8px;
          background: var(--primary);
          border-radius: 4px;
          overflow: hidden;
        }

        .purse-bar {
          height: 100%;
          background: var(--gradient-accent);
          border-radius: 4px;
          transition: width 0.5s ease;
        }

        .purse-amount {
          min-width: 80px;
          text-align: right;
          font-weight: 600;
          color: var(--accent-gold);
        }

        .sale-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-sm);
          background: var(--primary);
          border-radius: var(--radius-sm);
        }

        .sale-player .player-name {
          display: block;
          font-weight: 600;
        }

        .sale-player .player-role {
          font-size: 12px;
          color: var(--text-secondary);
        }

        .sale-details {
          text-align: right;
        }

        .sale-details .team-name {
          display: block;
          font-size: 12px;
          color: var(--text-secondary);
        }

        .empty-message {
          color: var(--text-secondary);
          text-align: center;
          padding: var(--spacing-lg);
        }

        @media (max-width: 1200px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
        </div>
    );
};

export default Dashboard;
