const mongoose = require('mongoose');

const bidHistorySchema = new mongoose.Schema({
    playerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Player',
        required: true
    },
    teamId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team',
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

const auctionStateSchema = new mongoose.Schema({
    currentPlayerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Player',
        default: null
    },
    currentBiddingTeamId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team',
        default: null
    },
    auctionStatus: {
        type: String,
        enum: ['idle', 'live', 'paused', 'stopped'],
        default: 'idle'
    },
    bidHistory: [bidHistorySchema],
    lastAction: {
        type: {
            type: String,
            enum: ['bid', 'sell', 'unsold', 'start', 'pause', 'reset']
        },
        playerId: mongoose.Schema.Types.ObjectId,
        teamId: mongoose.Schema.Types.ObjectId,
        amount: Number,
        previousState: mongoose.Schema.Types.Mixed,
        timestamp: Date
    }
}, {
    timestamps: true
});

// Ensure only one auction state document exists
auctionStateSchema.statics.getState = async function () {
    let state = await this.findOne();
    if (!state) {
        state = await this.create({});
    }
    return state;
};

module.exports = mongoose.model('AuctionState', auctionStateSchema);
