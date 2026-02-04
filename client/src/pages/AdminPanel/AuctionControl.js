import React, { useState } from 'react';
import { FiPlay, FiPause, FiSquare, FiRotateCcw, FiCheck, FiX, FiPlus, FiMinus, FiRefreshCw } from 'react-icons/fi';
import { useAuction } from '../../context/AuctionContext';
import { auctionAPI } from '../../services/api';

const AuctionControl = () => {
    const { players, teams, currentPlayer, currentBiddingTeam, auctionState, fetchData } = useAuction();
    const [loading, setLoading] = useState(false);
    const [bidAmount, setBidAmount] = useState(0);
    const [selectedTeam, setSelectedTeam] = useState('');

    const upcomingPlayers = players.filter(p => p.status === 'upcoming');
    const unsoldPlayers = players.filter(p => p.status === 'unsold');

    const formatPrice = (price) => {
        if (price >= 10000000) return `₹${(price / 10000000).toFixed(2)} Cr`;
        if (price >= 100000) return `₹${(price / 100000).toFixed(2)} L`;
        return `₹${price.toLocaleString()}`;
    };

    const getBidIncrement = (currentBid) => {
        if (currentBid >= 10000000) return 2500000; // 25L for 1Cr+
        if (currentBid >= 5000000) return 1000000;  // 10L for 50L+
        if (currentBid >= 1000000) return 500000;   // 5L for 10L+
        if (currentBid >= 500000) return 100000;    // 1L for 5L+
        return 50000; // 50K default
    };

    const handleStartAuction = async () => {
        setLoading(true);
        try {
            await auctionAPI.start();
        } catch (error) {
            alert(error.response?.data?.message || 'Error starting auction');
        } finally {
            setLoading(false);
        }
    };

    const handlePauseAuction = async () => {
        setLoading(true);
        try {
            await auctionAPI.pause();
        } catch (error) {
            alert(error.response?.data?.message || 'Error pausing auction');
        } finally {
            setLoading(false);
        }
    };

    const handleStopAuction = async () => {
        if (window.confirm('Are you sure you want to stop the auction?')) {
            setLoading(true);
            try {
                await auctionAPI.stop();
            } catch (error) {
                alert(error.response?.data?.message || 'Error stopping auction');
            } finally {
                setLoading(false);
            }
        }
    };

    const handleSelectPlayer = async (playerId) => {
        setLoading(true);
        try {
            const response = await auctionAPI.nextPlayer(playerId);
            setBidAmount(response.data.player.basePrice);
            setSelectedTeam('');
        } catch (error) {
            alert(error.response?.data?.message || 'Error selecting player');
        } finally {
            setLoading(false);
        }
    };

    const handlePlaceBid = async () => {
        if (!selectedTeam) {
            alert('Please select a team');
            return;
        }
        setLoading(true);
        try {
            await auctionAPI.placeBid({
                playerId: currentPlayer._id,
                teamId: selectedTeam,
                amount: bidAmount
            });
            setBidAmount(bidAmount + getBidIncrement(bidAmount));
            setSelectedTeam('');
        } catch (error) {
            alert(error.response?.data?.message || 'Error placing bid');
        } finally {
            setLoading(false);
        }
    };

    const handleSellPlayer = async () => {
        if (!currentBiddingTeam) {
            alert('No team has placed a bid');
            return;
        }
        setLoading(true);
        try {
            await auctionAPI.sell({
                playerId: currentPlayer._id,
                teamId: currentBiddingTeam._id
            });
            setBidAmount(0);
            setSelectedTeam('');
        } catch (error) {
            alert(error.response?.data?.message || 'Error selling player');
        } finally {
            setLoading(false);
        }
    };

    const handleUnsoldPlayer = async () => {
        setLoading(true);
        try {
            await auctionAPI.unsold(currentPlayer._id);
            setBidAmount(0);
            setSelectedTeam('');
        } catch (error) {
            alert(error.response?.data?.message || 'Error marking player unsold');
        } finally {
            setLoading(false);
        }
    };

    const handleUndo = async () => {
        if (window.confirm('Are you sure you want to undo the last action?')) {
            setLoading(true);
            try {
                await auctionAPI.undo();
                fetchData();
            } catch (error) {
                alert(error.response?.data?.message || 'No action to undo');
            } finally {
                setLoading(false);
            }
        }
    };

    const handleResetAuction = async () => {
        if (window.confirm('Are you sure you want to reset the entire auction? This will clear all sales.')) {
            setLoading(true);
            try {
                await auctionAPI.reset();
                fetchData();
            } catch (error) {
                alert(error.response?.data?.message || 'Error resetting auction');
            } finally {
                setLoading(false);
            }
        }
    };

    return (
        <div className="auction-control">
            <div className="page-header">
                <h1 className="page-title">Auction Control</h1>
                <div className="page-actions">
                    <span className={`status-badge ${auctionState?.auctionStatus || 'idle'}`}>
                        {auctionState?.auctionStatus?.toUpperCase() || 'IDLE'}
                    </span>
                </div>
            </div>

            <div className="control-grid">
                {/* Auction Controls */}
                <div className="card control-card">
                    <div className="card-header">
                        <h3 className="card-title">Auction Controls</h3>
                    </div>
                    <div className="control-buttons">
                        {auctionState?.auctionStatus !== 'live' ? (
                            <button
                                className="btn btn-success btn-lg"
                                onClick={handleStartAuction}
                                disabled={loading}
                            >
                                <FiPlay /> Start Auction
                            </button>
                        ) : (
                            <button
                                className="btn btn-warning btn-lg"
                                onClick={handlePauseAuction}
                                disabled={loading}
                            >
                                <FiPause /> Pause Auction
                            </button>
                        )}
                        <button
                            className="btn btn-danger btn-lg"
                            onClick={handleStopAuction}
                            disabled={loading || auctionState?.auctionStatus === 'stopped'}
                        >
                            <FiSquare /> Stop Auction
                        </button>
                    </div>
                    <div className="control-secondary">
                        <button
                            className="btn btn-secondary"
                            onClick={handleUndo}
                            disabled={loading}
                        >
                            <FiRotateCcw /> Undo Last Action
                        </button>
                        <button
                            className="btn btn-danger"
                            onClick={handleResetAuction}
                            disabled={loading}
                        >
                            <FiRefreshCw /> Reset Auction
                        </button>
                    </div>
                </div>

                {/* Current Player */}
                <div className="card current-player-card">
                    <div className="card-header">
                        <h3 className="card-title">Current Player</h3>
                        {currentPlayer && (
                            <span className="badge badge-live">LIVE</span>
                        )}
                    </div>
                    {currentPlayer ? (
                        <div className="current-player">
                            <div className="player-photo">
                                {currentPlayer.photo ? (
                                    <img src={`http://localhost:5000${currentPlayer.photo}`} alt={currentPlayer.name} />
                                ) : (
                                    <span className="photo-placeholder">🏏</span>
                                )}
                            </div>
                            <div className="player-info">
                                <h2 className="player-name">{currentPlayer.name}</h2>
                                <p className="player-role">{currentPlayer.role}</p>
                                <p className="player-id">{currentPlayer.playerId}</p>
                            </div>
                            <div className="bid-info">
                                <span className="label">Current Bid</span>
                                <span className="price price-xl">{formatPrice(currentPlayer.currentBid)}</span>
                                {currentBiddingTeam && (
                                    <span className="bidding-team">{currentBiddingTeam.name}</span>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="no-player">
                            <span className="empty-icon">🏏</span>
                            <p>No player selected</p>
                            <p className="hint">Select a player from the queue below</p>
                        </div>
                    )}
                </div>

                {/* Bidding Panel */}
                {currentPlayer && (
                    <div className="card bidding-panel">
                        <div className="card-header">
                            <h3 className="card-title">Place Bid</h3>
                        </div>
                        <div className="bid-controls">
                            <div className="bid-amount-control">
                                <button
                                    className="btn btn-secondary"
                                    onClick={() => setBidAmount(Math.max(currentPlayer.currentBid, bidAmount - getBidIncrement(bidAmount)))}
                                >
                                    <FiMinus />
                                </button>
                                <input
                                    type="number"
                                    className="form-input bid-input"
                                    value={bidAmount}
                                    onChange={(e) => setBidAmount(Number(e.target.value))}
                                />
                                <button
                                    className="btn btn-secondary"
                                    onClick={() => setBidAmount(bidAmount + getBidIncrement(bidAmount))}
                                >
                                    <FiPlus />
                                </button>
                            </div>
                            <span className="bid-display">{formatPrice(bidAmount)}</span>
                        </div>
                        <div className="team-selector">
                            <label className="form-label">Select Team</label>
                            <div className="team-buttons">
                                {teams.map(team => (
                                    <button
                                        key={team._id}
                                        className={`team-btn ${selectedTeam === team._id ? 'active' : ''} ${bidAmount > team.purse ? 'disabled' : ''}`}
                                        onClick={() => setSelectedTeam(team._id)}
                                        disabled={bidAmount > team.purse}
                                    >
                                        <span className="team-name">{team.name}</span>
                                        <span className="team-purse">{formatPrice(team.purse)}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="bid-actions">
                            <button
                                className="btn btn-primary btn-lg"
                                onClick={handlePlaceBid}
                                disabled={loading || !selectedTeam}
                            >
                                Place Bid
                            </button>
                        </div>
                        <div className="sale-actions">
                            <button
                                className="btn btn-success btn-lg"
                                onClick={handleSellPlayer}
                                disabled={loading || !currentBiddingTeam}
                            >
                                <FiCheck /> SOLD 🔨
                            </button>
                            <button
                                className="btn btn-danger btn-lg"
                                onClick={handleUnsoldPlayer}
                                disabled={loading}
                            >
                                <FiX /> UNSOLD
                            </button>
                        </div>
                    </div>
                )}

                {/* Player Queue */}
                <div className="card player-queue">
                    <div className="card-header">
                        <h3 className="card-title">Player Queue ({upcomingPlayers.length})</h3>
                    </div>
                    <div className="queue-list">
                        {upcomingPlayers.slice(0, 10).map(player => (
                            <div
                                key={player._id}
                                className="queue-item"
                                onClick={() => handleSelectPlayer(player._id)}
                            >
                                <div className="queue-player-info">
                                    <span className="queue-player-name">{player.name}</span>
                                    <span className="queue-player-role">{player.role}</span>
                                </div>
                                <span className="queue-player-price">{formatPrice(player.basePrice)}</span>
                            </div>
                        ))}
                        {upcomingPlayers.length === 0 && (
                            <p className="empty-message">No upcoming players</p>
                        )}
                    </div>
                    {unsoldPlayers.length > 0 && (
                        <>
                            <div className="card-header" style={{ marginTop: 'var(--spacing-lg)' }}>
                                <h3 className="card-title">Unsold Players ({unsoldPlayers.length})</h3>
                            </div>
                            <div className="queue-list unsold-list">
                                {unsoldPlayers.map(player => (
                                    <div
                                        key={player._id}
                                        className="queue-item unsold"
                                        onClick={() => handleSelectPlayer(player._id)}
                                    >
                                        <div className="queue-player-info">
                                            <span className="queue-player-name">{player.name}</span>
                                            <span className="queue-player-role">{player.role}</span>
                                        </div>
                                        <span className="queue-player-price">{formatPrice(player.basePrice)}</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>

            <style>{`
        .control-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: var(--spacing-lg);
        }

        .status-badge {
          padding: var(--spacing-sm) var(--spacing-lg);
          border-radius: var(--radius-sm);
          font-weight: 700;
          font-size: 14px;
        }

        .status-badge.live {
          background: var(--accent);
          animation: pulse 1.5s infinite;
        }

        .status-badge.paused {
          background: var(--warning);
          color: var(--primary);
        }

        .status-badge.stopped, .status-badge.idle {
          background: var(--text-secondary);
        }

        .control-buttons {
          display: flex;
          gap: var(--spacing-md);
          margin-bottom: var(--spacing-lg);
        }

        .control-secondary {
          display: flex;
          gap: var(--spacing-md);
        }

        .current-player-card {
          grid-column: span 2;
        }

        .current-player {
          display: flex;
          align-items: center;
          gap: var(--spacing-xl);
        }

        .player-photo {
          width: 120px;
          height: 120px;
          border-radius: var(--radius-lg);
          background: var(--primary);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }

        .player-photo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .photo-placeholder {
          font-size: 48px;
        }

        .player-info {
          flex: 1;
        }

        .player-name {
          font-family: var(--font-display);
          font-size: 32px;
          font-weight: 800;
          margin-bottom: var(--spacing-xs);
        }

        .player-role {
          font-size: 16px;
          color: var(--text-secondary);
        }

        .player-id {
          font-size: 14px;
          color: var(--accent);
        }

        .bid-info {
          text-align: right;
        }

        .bid-info .label {
          display: block;
          font-size: 12px;
          color: var(--text-secondary);
          text-transform: uppercase;
        }

        .bidding-team {
          display: block;
          font-size: 16px;
          color: var(--success);
          font-weight: 600;
          margin-top: var(--spacing-xs);
        }

        .no-player {
          text-align: center;
          padding: var(--spacing-2xl);
        }

        .empty-icon {
          font-size: 64px;
          display: block;
          margin-bottom: var(--spacing-md);
        }

        .hint {
          color: var(--text-secondary);
          font-size: 14px;
        }

        .bidding-panel {
          grid-column: span 2;
        }

        .bid-controls {
          display: flex;
          align-items: center;
          gap: var(--spacing-lg);
          margin-bottom: var(--spacing-lg);
        }

        .bid-amount-control {
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
        }

        .bid-input {
          width: 150px;
          text-align: center;
          font-size: 18px;
          font-weight: 700;
        }

        .bid-display {
          font-size: 24px;
          font-weight: 700;
          color: var(--accent-gold);
        }

        .team-selector {
          margin-bottom: var(--spacing-lg);
        }

        .team-buttons {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: var(--spacing-sm);
          margin-top: var(--spacing-sm);
        }

        .team-btn {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          padding: var(--spacing-md);
          background: var(--primary);
          border: 2px solid var(--border-color);
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .team-btn:hover:not(.disabled) {
          border-color: var(--accent);
        }

        .team-btn.active {
          border-color: var(--success);
          background: rgba(0, 200, 83, 0.1);
        }

        .team-btn.disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .team-btn .team-name {
          font-weight: 600;
          color: var(--text-primary);
        }

        .team-btn .team-purse {
          font-size: 12px;
          color: var(--accent-gold);
        }

        .bid-actions {
          margin-bottom: var(--spacing-lg);
        }

        .sale-actions {
          display: flex;
          gap: var(--spacing-lg);
        }

        .sale-actions .btn {
          flex: 1;
        }

        .player-queue {
          grid-column: span 2;
        }

        .queue-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-sm);
          max-height: 300px;
          overflow-y: auto;
        }

        .queue-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-md);
          background: var(--primary);
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .queue-item:hover {
          background: var(--bg-card-hover);
          transform: translateX(4px);
        }

        .queue-item.unsold {
          border-left: 3px solid var(--warning);
        }

        .queue-player-info {
          display: flex;
          flex-direction: column;
        }

        .queue-player-name {
          font-weight: 600;
        }

        .queue-player-role {
          font-size: 12px;
          color: var(--text-secondary);
        }

        .queue-player-price {
          color: var(--accent-gold);
          font-weight: 600;
        }

        .empty-message {
          color: var(--text-secondary);
          text-align: center;
          padding: var(--spacing-lg);
        }

        @media (max-width: 1200px) {
          .control-grid {
            grid-template-columns: 1fr;
          }

          .current-player-card,
          .bidding-panel,
          .player-queue {
            grid-column: span 1;
          }

          .current-player {
            flex-direction: column;
            text-align: center;
          }

          .bid-info {
            text-align: center;
          }
        }
      `}</style>
        </div>
    );
};

export default AuctionControl;
