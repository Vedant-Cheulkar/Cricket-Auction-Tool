const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
    playerId: {
        type: String,
        unique: true,
        required: true
    },
    name: {
        type: String,
        required: [true, 'Player name is required'],
        trim: true
    },
    photo: {
        type: String,
        default: ''
    },
    role: {
        type: String,
        enum: ['Batsman', 'Bowler', 'All-rounder'],
        required: [true, 'Player role is required']
    },
    basePrice: {
        type: Number,
        required: [true, 'Base price is required'],
        min: 0
    },
    currentBid: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['upcoming', 'live', 'sold', 'unsold'],
        default: 'upcoming'
    },
    soldToTeamId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team',
        default: null
    },
    soldPrice: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Auto-generate playerId before saving
playerSchema.pre('save', async function (next) {
    if (!this.playerId) {
        const count = await mongoose.model('Player').countDocuments();
        this.playerId = `GPL-${String(count + 1).padStart(3, '0')}`;
    }
    next();
});

module.exports = mongoose.model('Player', playerSchema);
