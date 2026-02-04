import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import socket from '../socket';
import { playerAPI, teamAPI, auctionAPI } from '../services/api';

const AuctionContext = createContext();

export const useAuction = () => {
    const context = useContext(AuctionContext);
    if (!context) {
        throw new Error('useAuction must be used within an AuctionProvider');
    }
    return context;
};

export const AuctionProvider = ({ children }) => {
    const [players, setPlayers] = useState([]);
    const [teams, setTeams] = useState([]);
    const [auctionState, setAuctionState] = useState(null);
    const [currentPlayer, setCurrentPlayer] = useState(null);
    const [currentBiddingTeam, setCurrentBiddingTeam] = useState(null);
    const [soldPlayers, setSoldPlayers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [connected, setConnected] = useState(false);

    // Fetch initial data
    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const [playersRes, teamsRes, stateRes] = await Promise.all([
                playerAPI.getAll(),
                teamAPI.getAll(),
                auctionAPI.getState()
            ]);

            setPlayers(playersRes.data);
            setTeams(teamsRes.data);
            setAuctionState(stateRes.data);

            if (stateRes.data?.currentPlayerId) {
                setCurrentPlayer(stateRes.data.currentPlayerId);
            }
            if (stateRes.data?.currentBiddingTeamId) {
                setCurrentBiddingTeam(stateRes.data.currentBiddingTeamId);
            }

            // Set sold players
            const sold = playersRes.data.filter(p => p.status === 'sold');
            setSoldPlayers(sold);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Socket connection handlers
    useEffect(() => {
        socket.on('connect', () => {
            console.log('Connected to server');
            setConnected(true);
            socket.emit('request:state');
        });

        socket.on('disconnect', () => {
            console.log('Disconnected from server');
            setConnected(false);
        });

        socket.on('state:sync', (data) => {
            setPlayers(data.players);
            setTeams(data.teams);
            setAuctionState(data.auctionState);
            if (data.auctionState?.currentPlayerId) {
                setCurrentPlayer(data.auctionState.currentPlayerId);
            }
        });

        socket.on('player:updated', ({ player }) => {
            setPlayers(prev => prev.map(p => p._id === player._id ? player : p));
            if (player.status === 'live') {
                setCurrentPlayer(player);
            }
        });

        socket.on('player:created', (player) => {
            setPlayers(prev => [player, ...prev]);
        });

        socket.on('player:deleted', ({ playerId }) => {
            setPlayers(prev => prev.filter(p => p._id !== playerId));
        });

        socket.on('players:imported', (newPlayers) => {
            setPlayers(prev => [...newPlayers, ...prev]);
        });

        socket.on('bid:updated', ({ playerId, teamId, teamName, amount }) => {
            setPlayers(prev => prev.map(p =>
                p._id === playerId ? { ...p, currentBid: amount } : p
            ));
            setCurrentPlayer(prev => prev?._id === playerId ? { ...prev, currentBid: amount } : prev);
            setCurrentBiddingTeam({ _id: teamId, name: teamName });
        });

        socket.on('player:sold', ({ player, team, finalPrice }) => {
            setPlayers(prev => prev.map(p => p._id === player._id ? player : p));
            setTeams(prev => prev.map(t => t._id === team._id ? team : t));
            setSoldPlayers(prev => [{ ...player, soldToTeam: team, soldPrice: finalPrice }, ...prev]);
            setCurrentPlayer(null);
            setCurrentBiddingTeam(null);
        });

        socket.on('player:unsold', ({ player }) => {
            setPlayers(prev => prev.map(p => p._id === player._id ? player : p));
            setCurrentPlayer(null);
            setCurrentBiddingTeam(null);
        });

        socket.on('team:created', (team) => {
            setTeams(prev => [...prev, team]);
        });

        socket.on('team:updated', (team) => {
            setTeams(prev => prev.map(t => t._id === team._id ? team : t));
        });

        socket.on('team:deleted', ({ teamId }) => {
            setTeams(prev => prev.filter(t => t._id !== teamId));
        });

        socket.on('auction:status', ({ status, currentPlayer }) => {
            setAuctionState(prev => ({ ...prev, auctionStatus: status }));
            if (currentPlayer) {
                setCurrentPlayer(currentPlayer);
            }
        });

        socket.on('auction:reset', () => {
            fetchData();
        });

        socket.on('players:reset', (resetPlayers) => {
            setPlayers(resetPlayers);
            setSoldPlayers([]);
            setCurrentPlayer(null);
        });

        socket.on('teams:reset', (resetTeams) => {
            setTeams(resetTeams);
        });

        return () => {
            socket.off('connect');
            socket.off('disconnect');
            socket.off('state:sync');
            socket.off('player:updated');
            socket.off('player:created');
            socket.off('player:deleted');
            socket.off('players:imported');
            socket.off('bid:updated');
            socket.off('player:sold');
            socket.off('player:unsold');
            socket.off('team:created');
            socket.off('team:updated');
            socket.off('team:deleted');
            socket.off('auction:status');
            socket.off('auction:reset');
            socket.off('players:reset');
            socket.off('teams:reset');
        };
    }, [fetchData]);

    const value = {
        players,
        teams,
        auctionState,
        currentPlayer,
        currentBiddingTeam,
        soldPlayers,
        loading,
        connected,
        fetchData,
        setCurrentPlayer,
        setCurrentBiddingTeam
    };

    return (
        <AuctionContext.Provider value={value}>
            {children}
        </AuctionContext.Provider>
    );
};

export default AuctionContext;
