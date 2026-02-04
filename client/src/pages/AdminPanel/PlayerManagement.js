import React, { useState, useRef } from 'react';
import { FiPlus, FiUpload, FiEdit2, FiTrash2, FiSearch, FiX } from 'react-icons/fi';
import { useAuction } from '../../context/AuctionContext';
import { playerAPI } from '../../services/api';

const PlayerManagement = () => {
    const { players, fetchData } = useAuction();
    const [showModal, setShowModal] = useState(false);
    const [editingPlayer, setEditingPlayer] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterRole, setFilterRole] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef(null);
    const importInputRef = useRef(null);

    const [formData, setFormData] = useState({
        name: '',
        role: 'Batsman',
        basePrice: '',
        photo: null
    });

    const filteredPlayers = players.filter(player => {
        const matchesSearch = player.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesRole = !filterRole || player.role === filterRole;
        const matchesStatus = !filterStatus || player.status === filterStatus;
        return matchesSearch && matchesRole && matchesStatus;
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
            data.append('role', formData.role);
            data.append('basePrice', formData.basePrice);
            if (formData.photo) {
                data.append('photo', formData.photo);
            }

            if (editingPlayer) {
                await playerAPI.update(editingPlayer._id, data);
            } else {
                await playerAPI.create(data);
            }

            setShowModal(false);
            setEditingPlayer(null);
            setFormData({ name: '', role: 'Batsman', basePrice: '', photo: null });
            fetchData();
        } catch (error) {
            alert(error.response?.data?.message || 'Error saving player');
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (player) => {
        setEditingPlayer(player);
        setFormData({
            name: player.name,
            role: player.role,
            basePrice: player.basePrice,
            photo: null
        });
        setShowModal(true);
    };

    const handleDelete = async (playerId) => {
        if (window.confirm('Are you sure you want to delete this player?')) {
            try {
                await playerAPI.delete(playerId);
                fetchData();
            } catch (error) {
                alert(error.response?.data?.message || 'Error deleting player');
            }
        }
    };

    const handleImport = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setLoading(true);
        try {
            const data = new FormData();
            data.append('file', file);
            const response = await playerAPI.import(data);
            alert(response.data.message);
            fetchData();
        } catch (error) {
            alert(error.response?.data?.message || 'Error importing players');
        } finally {
            setLoading(false);
            e.target.value = '';
        }
    };

    return (
        <div className="player-management">
            <div className="page-header">
                <h1 className="page-title">Player Management</h1>
                <div className="page-actions">
                    <input
                        type="file"
                        ref={importInputRef}
                        onChange={handleImport}
                        accept=".xlsx,.xls,.csv"
                        style={{ display: 'none' }}
                    />
                    <button
                        className="btn btn-secondary"
                        onClick={() => importInputRef.current?.click()}
                        disabled={loading}
                    >
                        <FiUpload /> Import Excel/CSV
                    </button>
                    <button
                        className="btn btn-primary"
                        onClick={() => {
                            setEditingPlayer(null);
                            setFormData({ name: '', role: 'Batsman', basePrice: '', photo: null });
                            setShowModal(true);
                        }}
                    >
                        <FiPlus /> Add Player
                    </button>
                </div>
            </div>

            <div className="filters-bar">
                <div className="search-box">
                    <FiSearch />
                    <input
                        type="text"
                        placeholder="Search players..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <select
                    className="form-select"
                    value={filterRole}
                    onChange={(e) => setFilterRole(e.target.value)}
                >
                    <option value="">All Roles</option>
                    <option value="Batsman">Batsman</option>
                    <option value="Bowler">Bowler</option>
                    <option value="All-rounder">All-rounder</option>
                </select>
                <select
                    className="form-select"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                >
                    <option value="">All Status</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="live">Live</option>
                    <option value="sold">Sold</option>
                    <option value="unsold">Unsold</option>
                </select>
            </div>

            <div className="card">
                <table className="table">
                    <thead>
                        <tr>
                            <th>Player ID</th>
                            <th>Name</th>
                            <th>Role</th>
                            <th>Base Price</th>
                            <th>Status</th>
                            <th>Sold To</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredPlayers.map(player => (
                            <tr key={player._id}>
                                <td><code>{player.playerId}</code></td>
                                <td>
                                    <div className="player-cell">
                                        {player.photo && (
                                            <img
                                                src={`http://localhost:5000${player.photo}`}
                                                alt={player.name}
                                                className="player-thumb"
                                            />
                                        )}
                                        <span>{player.name}</span>
                                    </div>
                                </td>
                                <td>{player.role}</td>
                                <td className="price">{formatPrice(player.basePrice)}</td>
                                <td>
                                    <span className={`badge badge-${player.status}`}>
                                        {player.status}
                                    </span>
                                </td>
                                <td>{player.soldToTeamId?.name || '-'}</td>
                                <td>
                                    <div className="action-buttons">
                                        <button
                                            className="btn btn-sm btn-secondary"
                                            onClick={() => handleEdit(player)}
                                            disabled={player.status === 'sold'}
                                        >
                                            <FiEdit2 />
                                        </button>
                                        <button
                                            className="btn btn-sm btn-danger"
                                            onClick={() => handleDelete(player._id)}
                                            disabled={player.status === 'sold'}
                                        >
                                            <FiTrash2 />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {filteredPlayers.length === 0 && (
                            <tr>
                                <td colSpan="7" className="empty-message">No players found</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">
                                {editingPlayer ? 'Edit Player' : 'Add New Player'}
                            </h2>
                            <button className="modal-close" onClick={() => setShowModal(false)}>
                                <FiX />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">Player Name *</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Role *</label>
                                <select
                                    className="form-select"
                                    value={formData.role}
                                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                >
                                    <option value="Batsman">Batsman</option>
                                    <option value="Bowler">Bowler</option>
                                    <option value="All-rounder">All-rounder</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Base Price (₹) *</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={formData.basePrice}
                                    onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                                    required
                                    min="0"
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Photo</label>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={(e) => setFormData({ ...formData, photo: e.target.files[0] })}
                                    accept="image/*"
                                    className="form-input"
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary" disabled={loading}>
                                    {loading ? 'Saving...' : (editingPlayer ? 'Update' : 'Add Player')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style>{`
        .filters-bar {
          display: flex;
          gap: var(--spacing-md);
          margin-bottom: var(--spacing-lg);
        }

        .search-box {
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
          padding: var(--spacing-sm) var(--spacing-md);
          flex: 1;
          max-width: 300px;
        }

        .search-box input {
          border: none;
          background: none;
          color: var(--text-primary);
          outline: none;
          flex: 1;
        }

        .filters-bar .form-select {
          width: auto;
          min-width: 150px;
        }

        .player-cell {
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
        }

        .player-thumb {
          width: 32px;
          height: 32px;
          border-radius: var(--radius-full);
          object-fit: cover;
        }

        .action-buttons {
          display: flex;
          gap: var(--spacing-xs);
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: var(--spacing-md);
          margin-top: var(--spacing-lg);
        }

        .empty-message {
          text-align: center;
          color: var(--text-secondary);
          padding: var(--spacing-xl);
        }

        code {
          background: var(--primary);
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 12px;
        }
      `}</style>
        </div>
    );
};

export default PlayerManagement;
