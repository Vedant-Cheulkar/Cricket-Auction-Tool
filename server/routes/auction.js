const express = require('express');
const router = express.Router();
const Player = require('../models/Player');
const Team = require('../models/Team');
const AuctionState = require('../models/AuctionState');

// GET current auction state
router.get('/state', async (req, res) => {
    try {
        const state = await AuctionState.getState();
        const populatedState = await AuctionState.findById(state._id)
            .populate('currentPlayerId')
            .populate('currentBiddingTeamId');

        res.json(populatedState);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST start/resume auction
router.post('/start', async (req, res) => {
    try {
        const state = await AuctionState.getState();
        state.auctionStatus = 'live';
        await state.save();

        const io = req.app.get('io');
        io.emit('auction:status', { status: 'live' });

        res.json({ message: 'Auction started', status: 'live' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST pause auction
router.post('/pause', async (req, res) => {
    try {
        const state = await AuctionState.getState();
        state.auctionStatus = 'paused';
        await state.save();

        const io = req.app.get('io');
        io.emit('auction:status', { status: 'paused' });

        res.json({ message: 'Auction paused', status: 'paused' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST stop auction
router.post('/stop', async (req, res) => {
    try {
        const state = await AuctionState.getState();
        state.auctionStatus = 'stopped';
        state.currentPlayerId = null;
        state.currentBiddingTeamId = null;
        await state.save();

        const io = req.app.get('io');
        io.emit('auction:status', { status: 'stopped' });

        res.json({ message: 'Auction stopped', status: 'stopped' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST select next player
router.post('/next-player', async (req, res) => {
    try {
        const { playerId } = req.body;

        const player = await Player.findById(playerId);
        if (!player) {
            return res.status(404).json({ message: 'Player not found' });
        }

        if (player.status !== 'upcoming') {
            return res.status(400).json({ message: 'Player is not available for auction' });
        }

        // Update player status
        player.status = 'live';
        player.currentBid = player.basePrice;
        await player.save();

        // Update auction state
        const state = await AuctionState.getState();
        state.currentPlayerId = playerId;
        state.currentBiddingTeamId = null;
        state.auctionStatus = 'live';
        state.bidHistory = [];
        await state.save();

        const io = req.app.get('io');
        io.emit('player:updated', { player });
        io.emit('auction:status', {
            status: 'live',
            currentPlayer: player
        });

        res.json({ message: 'Player selected', player });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST place bid
router.post('/bid', async (req, res) => {
    try {
        const { playerId, teamId, amount } = req.body;

        const player = await Player.findById(playerId);
        const team = await Team.findById(teamId);

        if (!player || !team) {
            return res.status(404).json({ message: 'Player or team not found' });
        }

        if (player.status !== 'live') {
            return res.status(400).json({ message: 'Player is not currently in auction' });
        }

        if (amount <= player.currentBid) {
            return res.status(400).json({ message: 'Bid must be higher than current bid' });
        }

        if (amount > team.purse) {
            return res.status(400).json({ message: 'Bid exceeds team purse' });
        }

        // Update player's current bid
        player.currentBid = amount;
        await player.save();

        // Update auction state
        const state = await AuctionState.getState();
        state.currentBiddingTeamId = teamId;
        state.bidHistory.push({ playerId, teamId, amount });
        await state.save();

        const io = req.app.get('io');
        io.emit('bid:updated', {
            playerId,
            teamId,
            teamName: team.name,
            amount,
            playerName: player.name
        });

        res.json({ message: 'Bid placed', player, team });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST sell player
router.post('/sell', async (req, res) => {
    try {
        const { playerId, teamId } = req.body;

        const player = await Player.findById(playerId);
        const team = await Team.findById(teamId);

        if (!player || !team) {
            return res.status(404).json({ message: 'Player or team not found' });
        }

        const finalPrice = player.currentBid || player.basePrice;

        if (finalPrice > team.purse) {
            return res.status(400).json({ message: 'Team purse insufficient' });
        }

        // Store previous state for undo
        const state = await AuctionState.getState();
        state.lastAction = {
            type: 'sell',
            playerId,
            teamId,
            amount: finalPrice,
            previousState: {
                playerStatus: player.status,
                teamPurse: team.purse,
                teamPlayers: [...team.players]
            },
            timestamp: new Date()
        };

        // Update player
        player.status = 'sold';
        player.soldToTeamId = teamId;
        player.soldPrice = finalPrice;
        await player.save();

        // Update team
        team.purse -= finalPrice;
        team.players.push(playerId);
        await team.save();

        // Clear current player
        state.currentPlayerId = null;
        state.currentBiddingTeamId = null;
        await state.save();

        const updatedTeam = await Team.findById(teamId).populate('players');

        const io = req.app.get('io');
        io.emit('player:sold', { player, team: updatedTeam, finalPrice });
        io.emit('team:updated', updatedTeam);

        res.json({ message: 'Player sold', player, team: updatedTeam, finalPrice });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST mark player as unsold
router.post('/unsold', async (req, res) => {
    try {
        const { playerId } = req.body;

        const player = await Player.findById(playerId);
        if (!player) {
            return res.status(404).json({ message: 'Player not found' });
        }

        // Store previous state for undo
        const state = await AuctionState.getState();
        state.lastAction = {
            type: 'unsold',
            playerId,
            previousState: {
                playerStatus: player.status,
                currentBid: player.currentBid
            },
            timestamp: new Date()
        };

        // Update player
        player.status = 'unsold';
        player.currentBid = 0;
        await player.save();

        // Clear current player
        state.currentPlayerId = null;
        state.currentBiddingTeamId = null;
        await state.save();

        const io = req.app.get('io');
        io.emit('player:unsold', { player });

        res.json({ message: 'Player marked as unsold', player });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST undo last action
router.post('/undo', async (req, res) => {
    try {
        const state = await AuctionState.getState();

        if (!state.lastAction || !state.lastAction.type) {
            return res.status(400).json({ message: 'No action to undo' });
        }

        const { type, playerId, teamId, previousState } = state.lastAction;
        const io = req.app.get('io');

        if (type === 'sell') {
            const player = await Player.findById(playerId);
            const team = await Team.findById(teamId);

            player.status = previousState.playerStatus;
            player.soldToTeamId = null;
            player.soldPrice = 0;
            await player.save();

            team.purse = previousState.teamPurse;
            team.players = previousState.teamPlayers;
            await team.save();

            io.emit('player:updated', { player });
            io.emit('team:updated', await Team.findById(teamId).populate('players'));
        } else if (type === 'unsold') {
            const player = await Player.findById(playerId);
            player.status = previousState.playerStatus;
            player.currentBid = previousState.currentBid;
            await player.save();

            io.emit('player:updated', { player });
        }

        state.lastAction = null;
        await state.save();

        res.json({ message: 'Action undone successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST reset entire auction
router.post('/reset', async (req, res) => {
    try {
        // Reset all players
        await Player.updateMany({}, {
            status: 'upcoming',
            currentBid: 0,
            soldToTeamId: null,
            soldPrice: 0
        });

        // Reset all teams
        const teams = await Team.find();
        for (const team of teams) {
            team.purse = team.initialPurse;
            team.players = [];
            await team.save();
        }

        // Reset auction state
        const state = await AuctionState.getState();
        state.currentPlayerId = null;
        state.currentBiddingTeamId = null;
        state.auctionStatus = 'idle';
        state.bidHistory = [];
        state.lastAction = null;
        await state.save();

        const io = req.app.get('io');
        io.emit('auction:reset');

        res.json({ message: 'Auction reset successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
