const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Team name is required'],
        unique: true,
        trim: true
    },
    logo: {
        type: String,
        default: ''
    },
    purse: {
        type: Number,
        required: [true, 'Team purse is required'],
        min: 0
    },
    initialPurse: {
        type: Number,
        required: true
    },
    players: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Player'
    }]
}, {
    timestamps: true
});

// Virtual for remaining purse percentage
teamSchema.virtual('pursePercentage').get(function () {
    return ((this.purse / this.initialPurse) * 100).toFixed(1);
});

// Ensure virtuals are included in JSON
teamSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Team', teamSchema);
