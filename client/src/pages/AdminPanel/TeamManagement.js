import React, { useState, useRef } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiX } from 'react-icons/fi';
import { useAuction } from '../../context/AuctionContext';
import { teamAPI } from '../../services/api';

const TeamManagement = () => {
    const { teams, fetchData } = useAuction();
    const [showModal, setShowModal] = useState(false);
    const [editingTeam, setEditingTeam] = useState(null);
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef(null);

    const [formData, setFormData] = useState({
        name: '',
        purse: '',
        logo: null
    });

    const formatPrice = (price) => {
        if (price >= 10000000) return `₹${(price / 10000000).toFixed(2)} Cr`;
        if (price >= 100000) return `₹${(price / 100000).toFixed(2)} L`;
        return `₹${price.toLocaleString()}`;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const data = new FormData();
            data.append('name', formData.name);
            data.append('purse', formData.purse);
            if (formData.logo) {
                data.append('logo', formData.logo);
            }

            if (editingTeam) {
                await teamAPI.update(editingTeam._id, data);
            } else {
                await teamAPI.create(data);
            }

            setShowModal(false);
            setEditingTeam(null);
            setFormData({ name: '', purse: '', logo: null });
            fetchData();
        } catch (error) {
            alert(error.response?.data?.message || 'Error saving team');
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (team) => {
        setEditingTeam(team);
        setFormData({
            name: team.name,
            purse: team.purse,
            logo: null
        });
        setShowModal(true);
    };

    const handleDelete = async (teamId) => {
        if (window.confirm('Are you sure you want to delete this team?')) {
            try {
                await teamAPI.delete(teamId);
                fetchData();
            } catch (error) {
                alert(error.response?.data?.message || 'Error deleting team');
            }
        }
    };

    return (
        <div className="team-management">
            <div className="page-header">
                <h1 className="page-title">Team Management</h1>
                <div className="page-actions">
                    <button
                        className="btn btn-primary"
                        onClick={() => {
                            setEditingTeam(null);
                            setFormData({ name: '', purse: '', logo: null });
                            setShowModal(true);
                        }}
                    >
                        <FiPlus /> Add Team
                    </button>
                </div>
            </div>

            <div className="teams-grid">
                {teams.map(team => (
                    <div key={team._id} className="team-card card animate-scale-in">
                        <div className="team-header">
                            <div className="team-logo">
                                {team.logo ? (
                                    <img src={`http://localhost:5000${team.logo}`} alt={team.name} />
                                ) : (
                                    <span className="logo-placeholder">🏏</span>
                                )}
                            </div>
                            <div className="team-actions">
                                <button
                                    className="btn btn-sm btn-secondary"
                                    onClick={() => handleEdit(team)}
                                >
                                    <FiEdit2 />
                                </button>
                                <button
                                    className="btn btn-sm btn-danger"
                                    onClick={() => handleDelete(team._id)}
                                >
                                    <FiTrash2 />
                                </button>
                            </div>
                        </div>
                        <h3 className="team-name">{team.name}</h3>
                        <div className="team-purse">
                            <span className="label">Remaining Purse</span>
                            <span className="price price-lg">{formatPrice(team.purse)}</span>
                            <div className="purse-bar-container">
                                <div
                                    className="purse-bar"
                                    style={{ width: `${(team.purse / team.initialPurse) * 100}%` }}
                                ></div>
                            </div>
                            <span className="purse-percentage">
                                {((team.purse / team.initialPurse) * 100).toFixed(0)}% remaining
                            </span>
                        </div>
                        <div className="team-players">
                            <span className="label">Players ({team.players?.length || 0})</span>
                            <div className="player-list">
                                {team.players?.slice(0, 5).map(player => (
                                    <div key={player._id} className="player-chip">
                                        {player.name}
                                    </div>
                                ))}
                                {team.players?.length > 5 && (
                                    <div className="player-chip more">+{team.players.length - 5} more</div>
                                )}
                                {(!team.players || team.players.length === 0) && (
                                    <span className="no-players">No players yet</span>
                                )}
                            </div>
                        </div>
                    </div>
                ))}

                {teams.length === 0 && (
                    <div className="empty-state card">
                        <span className="empty-icon">🏆</span>
                        <h3>No Teams Yet</h3>
                        <p>Create your first team to get started</p>
                        <button
                            className="btn btn-primary"
                            onClick={() => {
                                setEditingTeam(null);
                                setFormData({ name: '', purse: '', logo: null });
                                setShowModal(true);
                            }}
                        >
                            <FiPlus /> Add Team
                        </button>
                    </div>
                )}
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">
                                {editingTeam ? 'Edit Team' : 'Add New Team'}
                            </h2>
                            <button className="modal-close" onClick={() => setShowModal(false)}>
                                <FiX />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">Team Name *</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Initial Purse (₹) *</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={formData.purse}
                                    onChange={(e) => setFormData({ ...formData, purse: e.target.value })}
                                    required
                                    min="0"
                                    placeholder="e.g., 10000000 for 1 Cr"
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Team Logo</label>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={(e) => setFormData({ ...formData, logo: e.target.files[0] })}
                                    accept="image/*"
                                    className="form-input"
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary" disabled={loading}>
                                    {loading ? 'Saving...' : (editingTeam ? 'Update' : 'Add Team')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style>{`
        .teams-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: var(--spacing-lg);
        }

        .team-card {
          padding: var(--spacing-xl);
        }

        .team-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: var(--spacing-lg);
        }

        .team-logo {
          width: 64px;
          height: 64px;
          border-radius: var(--radius-md);
          background: var(--primary);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }

        .team-logo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .logo-placeholder {
          font-size: 32px;
        }

        .team-actions {
          display: flex;
          gap: var(--spacing-xs);
        }

        .team-name {
          font-family: var(--font-display);
          font-size: 24px;
          font-weight: 700;
          margin-bottom: var(--spacing-lg);
        }

        .team-purse {
          margin-bottom: var(--spacing-lg);
        }

        .team-purse .label,
        .team-players .label {
          display: block;
          font-size: 12px;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: var(--spacing-xs);
        }

        .purse-bar-container {
          height: 6px;
          background: var(--primary);
          border-radius: 3px;
          overflow: hidden;
          margin: var(--spacing-sm) 0;
        }

        .purse-bar {
          height: 100%;
          background: var(--gradient-gold);
          border-radius: 3px;
          transition: width 0.5s ease;
        }

        .purse-percentage {
          font-size: 12px;
          color: var(--text-secondary);
        }

        .player-list {
          display: flex;
          flex-wrap: wrap;
          gap: var(--spacing-xs);
        }

        .player-chip {
          padding: var(--spacing-xs) var(--spacing-sm);
          background: var(--primary);
          border-radius: var(--radius-sm);
          font-size: 12px;
        }

        .player-chip.more {
          background: var(--accent);
        }

        .no-players {
          color: var(--text-secondary);
          font-size: 14px;
        }

        .empty-state {
          grid-column: 1 / -1;
          text-align: center;
          padding: var(--spacing-2xl);
        }

        .empty-icon {
          font-size: 64px;
          display: block;
          margin-bottom: var(--spacing-lg);
        }

        .empty-state h3 {
          font-family: var(--font-display);
          font-size: 24px;
          margin-bottom: var(--spacing-sm);
        }

        .empty-state p {
          color: var(--text-secondary);
          margin-bottom: var(--spacing-lg);
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: var(--spacing-md);
          margin-top: var(--spacing-lg);
        }
      `}</style>
        </div>
    );
};

export default TeamManagement;
