const Player = require('../models/Player');
const Team = require('../models/Team');
const AuctionState = require('../models/AuctionState');

const setupSocketHandlers = (io) => {
    io.on('connection', (socket) => {
        console.log(`📱 Client connected: ${socket.id}`);

        // Send current auction state on connection
        socket.on('request:state', async () => {
            try {
                const state = await AuctionState.getState();
                const populatedState = await AuctionState.findById(state._id)
                    .populate('currentPlayerId')
                    .populate('currentBiddingTeamId');
                const teams = await Team.find().populate('players');
                const players = await Player.find();

                socket.emit('state:sync', {
                    auctionState: populatedState,
                    teams,
                    players
                });
            } catch (error) {
                socket.emit('error', { message: error.message });
            }
        });

        // Admin places a bid
        socket.on('admin:placeBid', async (data) => {
            try {
                const { playerId, teamId, amount } = data;

                const player = await Player.findById(playerId);
                const team = await Team.findById(teamId);

                if (!player || !team) {
                    socket.emit('error', { message: 'Player or team not found' });
                    return;
                }

                if (amount > team.purse) {
                    socket.emit('error', { message: 'Bid exceeds team purse' });
                    return;
                }

                // Update player's current bid
                player.currentBid = amount;
                await player.save();

                // Update auction state
                const auctionState = await AuctionState.getState();
                auctionState.currentBiddingTeamId = teamId;
                auctionState.bidHistory.push({
                    playerId,
                    teamId,
                    amount
                });
                await auctionState.save();

                // Broadcast to all clients
                io.emit('bid:updated', {
                    playerId,
                    teamId,
                    teamName: team.name,
                    amount,
                    playerName: player.name
                });
            } catch (error) {
                socket.emit('error', { message: error.message });
            }
        });

        // Admin sells player
        socket.on('admin:sellPlayer', async (data) => {
            try {
                const { playerId, teamId } = data;

                const player = await Player.findById(playerId);
                const team = await Team.findById(teamId);

                if (!player || !team) {
                    socket.emit('error', { message: 'Player or team not found' });
                    return;
                }

                const finalPrice = player.currentBid || player.basePrice;

                // Store previous state for undo
                const auctionState = await AuctionState.getState();
                auctionState.lastAction = {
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
                auctionState.currentPlayerId = null;
                auctionState.currentBiddingTeamId = null;
                await auctionState.save();

                // Broadcast to all clients
                io.emit('player:sold', {
                    player: await Player.findById(playerId),
                    team: await Team.findById(teamId).populate('players'),
                    finalPrice
                });

                io.emit('team:updated', await Team.findById(teamId).populate('players'));
            } catch (error) {
                socket.emit('error', { message: error.message });
            }
        });

        // Admin marks player as unsold
        socket.on('admin:unsoldPlayer', async (data) => {
            try {
                const { playerId } = data;

                const player = await Player.findById(playerId);
                if (!player) {
                    socket.emit('error', { message: 'Player not found' });
                    return;
                }

                // Store previous state for undo
                const auctionState = await AuctionState.getState();
                auctionState.lastAction = {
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
                auctionState.currentPlayerId = null;
                auctionState.currentBiddingTeamId = null;
                await auctionState.save();

                // Broadcast to all clients
                io.emit('player:unsold', {
                    player: await Player.findById(playerId)
                });
            } catch (error) {
                socket.emit('error', { message: error.message });
            }
        });

        // Admin selects next player
        socket.on('admin:nextPlayer', async (data) => {
            try {
                const { playerId } = data;

                const player = await Player.findById(playerId);
                if (!player) {
                    socket.emit('error', { message: 'Player not found' });
                    return;
                }

                // Update player status
                player.status = 'live';
                player.currentBid = player.basePrice;
                await player.save();

                // Update auction state
                const auctionState = await AuctionState.getState();
                auctionState.currentPlayerId = playerId;
                auctionState.currentBiddingTeamId = null;
                auctionState.auctionStatus = 'live';
                auctionState.bidHistory = [];
                await auctionState.save();

                // Broadcast to all clients
                io.emit('player:updated', {
                    player: await Player.findById(playerId)
                });

                io.emit('auction:status', {
                    status: 'live',
                    currentPlayer: await Player.findById(playerId)
                });
            } catch (error) {
                socket.emit('error', { message: error.message });
            }
        });

        // Admin undo last action
        socket.on('admin:undo', async () => {
            try {
                const auctionState = await AuctionState.getState();

                if (!auctionState.lastAction || !auctionState.lastAction.type) {
                    socket.emit('error', { message: 'No action to undo' });
                    return;
                }

                const { type, playerId, teamId, amount, previousState } = auctionState.lastAction;

                if (type === 'sell') {
                    // Reverse the sale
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

                // Clear last action
                auctionState.lastAction = null;
                await auctionState.save();

                socket.emit('undo:success', { message: 'Action undone successfully' });
            } catch (error) {
                socket.emit('error', { message: error.message });
            }
        });

        socket.on('disconnect', () => {
            console.log(`📴 Client disconnected: ${socket.id}`);
        });
    });
};

module.exports = setupSocketHandlers;
