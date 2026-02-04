import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiMaximize, FiMinimize, FiHome } from 'react-icons/fi';
import { useAuction } from '../../context/AuctionContext';
import './AuctionDisplay.css';

const AuctionDisplay = () => {
    const { teams, currentPlayer, currentBiddingTeam, soldPlayers, auctionState, connected } = useAuction();
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showSoldAnimation, setShowSoldAnimation] = useState(false);
    const [lastSoldPlayer, setLastSoldPlayer] = useState(null);

    const formatPrice = (price) => {
        if (price >= 10000000) return `₹${(price / 10000000).toFixed(2)} Cr`;
        if (price >= 100000) return `₹${(price / 100000).toFixed(2)} L`;
        return `₹${price?.toLocaleString() || 0}`;
    };

    // Watch for new sold players
    useEffect(() => {
        if (soldPlayers.length > 0 && soldPlayers[0] !== lastSoldPlayer) {
            setLastSoldPlayer(soldPlayers[0]);
            setShowSoldAnimation(true);
            setTimeout(() => setShowSoldAnimation(false), 3000);
        }
    }, [soldPlayers, lastSoldPlayer]);

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
            setIsFullscreen(true);
        } else {
            document.exitFullscreen();
            setIsFullscreen(false);
        }
    };

    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    return (
        <div className="auction-display">
            {/* Background Effects */}
            <div className="display-bg">
                <div className="bg-gradient"></div>
                <div className="bg-pattern"></div>
            </div>

            {/* Header */}
            <header className="display-header">
                <div className="header-left">
                    <Link to="/" className="home-link">
                        <FiHome />
                    </Link>
                    <div className="logo">
                        <span className="logo-icon">🏏</span>
                        <span className="logo-text">GPL</span>
                    </div>
                    <span className="league-name">Gharkul Premier League</span>
                </div>
                <div className="header-center">
                    <span className={`auction-status ${auctionState?.auctionStatus || 'idle'}`}>
                        {auctionState?.auctionStatus === 'live' && '🔴 '}
                        {auctionState?.auctionStatus?.toUpperCase() || 'AUCTION'}
                    </span>
                </div>
                <div className="header-right">
                    <div className="connection-indicator">
                        <span className={`status-dot ${connected ? 'connected' : 'disconnected'}`}></span>
                        {connected ? 'LIVE' : 'OFFLINE'}
                    </div>
                    <button className="fullscreen-btn" onClick={toggleFullscreen}>
                        {isFullscreen ? <FiMinimize /> : <FiMaximize />}
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <main className="display-main">
                {/* Left Team Panels */}
                <aside className="teams-panel left">
                    {teams.slice(0, Math.ceil(teams.length / 2)).map(team => (
                        <TeamCard key={team._id} team={team} formatPrice={formatPrice} isHighlighted={currentBiddingTeam?._id === team._id} />
                    ))}
                </aside>

                {/* Center - Current Player */}
                <section className="player-showcase">
                    {currentPlayer ? (
                        <div className={`player-card-large ${showSoldAnimation ? 'sold-animation' : ''}`}>
                            <div className="player-status-badge">
                                <span className={`status-tag ${currentPlayer.status}`}>
                                    {currentPlayer.status === 'live' && '🔥 BIDDING LIVE'}
                                    {currentPlayer.status === 'sold' && '🔨 SOLD'}
                                    {currentPlayer.status === 'unsold' && '❌ UNSOLD'}
                                </span>
                            </div>

                            <div className="player-photo-container">
                                {currentPlayer.photo ? (
                                    <img src={`http://localhost:5000${currentPlayer.photo}`} alt={currentPlayer.name} />
                                ) : (
                                    <div className="photo-placeholder">
                                        <span>🏏</span>
                                    </div>
                                )}
                                <div className="player-role-badge">{currentPlayer.role}</div>
                            </div>

                            <div className="player-details">
                                <span className="player-id">{currentPlayer.playerId}</span>
                                <h1 className="player-name">{currentPlayer.name}</h1>

                                <div className="price-section">
                                    <div className="base-price">
                                        <span className="label">Base Price</span>
                                        <span className="value">{formatPrice(currentPlayer.basePrice)}</span>
                                    </div>
                                    <div className="current-bid">
                                        <span className="label">Current Bid</span>
                                        <span className="value animate-pulse">{formatPrice(currentPlayer.currentBid)}</span>
                                    </div>
                                </div>

                                {currentBiddingTeam && (
                                    <div className="bidding-team-display">
                                        <span className="label">Highest Bidder</span>
                                        <span className="team-name">{currentBiddingTeam.name}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="no-player-display">
                            <div className="waiting-animation">
                                <span className="cricket-ball">🏏</span>
                            </div>
                            <h2>Waiting for Next Player</h2>
                            <p>The auction will begin shortly</p>
                        </div>
                    )}
                </section>

                {/* Right Team Panels */}
                <aside className="teams-panel right">
                    {teams.slice(Math.ceil(teams.length / 2)).map(team => (
                        <TeamCard key={team._id} team={team} formatPrice={formatPrice} isHighlighted={currentBiddingTeam?._id === team._id} />
                    ))}
                </aside>
            </main>

            {/* Bottom - Recently Sold */}
            <footer className="display-footer">
                <div className="sold-feed">
                    <h3>Recently Sold</h3>
                    <div className="sold-list">
                        {soldPlayers.slice(0, 5).map((player, index) => (
                            <div
                                key={player._id}
                                className={`sold-item ${index === 0 ? 'latest' : ''}`}
                                style={{ animationDelay: `${index * 0.1}s` }}
                            >
                                <span className="sold-player-name">{player.name}</span>
                                <span className="sold-arrow">→</span>
                                <span className="sold-team-name">{player.soldToTeam?.name || player.soldToTeamId?.name}</span>
                                <span className="sold-price">{formatPrice(player.soldPrice || player.currentBid)}</span>
                            </div>
                        ))}
                        {soldPlayers.length === 0 && (
                            <p className="no-sales">No players sold yet</p>
                        )}
                    </div>
                </div>
            </footer>

            {/* Sold Animation Overlay */}
            {showSoldAnimation && lastSoldPlayer && (
                <div className="sold-overlay">
                    <div className="sold-content">
                        <div className="sold-hammer">🔨</div>
                        <h1>SOLD!</h1>
                        <h2>{lastSoldPlayer.name}</h2>
                        <p>to {lastSoldPlayer.soldToTeam?.name}</p>
                        <span className="sold-final-price">{formatPrice(lastSoldPlayer.soldPrice)}</span>
                    </div>
                </div>
            )}
        </div>
    );
};

// Team Card Component
const TeamCard = ({ team, formatPrice, isHighlighted }) => {
    return (
        <div className={`team-card ${isHighlighted ? 'highlighted' : ''}`}>
            <div className="team-header">
                <div className="team-logo">
                    {team.logo ? (
                        <img src={`http://localhost:5000${team.logo}`} alt={team.name} />
                    ) : (
                        <span>🏆</span>
                    )}
                </div>
                <h3 className="team-name">{team.name}</h3>
            </div>
            <div className="team-purse">
                <span className="label">Purse</span>
                <span className="value">{formatPrice(team.purse)}</span>
                <div className="purse-bar">
                    <div
                        className="purse-fill"
                        style={{ width: `${(team.purse / team.initialPurse) * 100}%` }}
                    ></div>
                </div>
            </div>
            <div className="team-players">
                <span className="player-count">{team.players?.length || 0} Players</span>
                <div className="player-avatars">
                    {team.players?.slice(0, 4).map(player => (
                        <div key={player._id} className="player-avatar" title={player.name}>
                            {player.name?.charAt(0)}
                        </div>
                    ))}
                    {team.players?.length > 4 && (
                        <div className="player-avatar more">+{team.players.length - 4}</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AuctionDisplay;
