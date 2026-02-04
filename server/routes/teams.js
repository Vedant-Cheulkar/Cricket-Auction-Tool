const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Team = require('../models/Team');

// Configure multer for logo uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/teams/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
            return cb(new Error('Only image files are allowed'));
        }
        cb(null, true);
    }
});

// GET all teams
router.get('/', async (req, res) => {
    try {
        const teams = await Team.find().populate('players').sort({ name: 1 });
        res.json(teams);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET single team
router.get('/:id', async (req, res) => {
    try {
        const team = await Team.findById(req.params.id).populate('players');
        if (!team) {
            return res.status(404).json({ message: 'Team not found' });
        }
        res.json(team);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST create team
router.post('/', upload.single('logo'), async (req, res) => {
    try {
        const { name, purse } = req.body;

        const teamData = {
            name,
            purse: Number(purse),
            initialPurse: Number(purse),
            logo: req.file ? `/uploads/teams/${req.file.filename}` : '',
            players: []
        };

        const team = new Team(teamData);
        await team.save();

        // Emit socket event
        const io = req.app.get('io');
        io.emit('team:created', team);

        res.status(201).json(team);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// PUT update team
router.put('/:id', upload.single('logo'), async (req, res) => {
    try {
        const { name, purse } = req.body;
        const updateData = { name };

        if (purse !== undefined) {
            updateData.purse = Number(purse);
        }

        if (req.file) {
            updateData.logo = `/uploads/teams/${req.file.filename}`;
        }

        const team = await Team.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        ).populate('players');

        if (!team) {
            return res.status(404).json({ message: 'Team not found' });
        }

        // Emit socket event
        const io = req.app.get('io');
        io.emit('team:updated', team);

        res.json(team);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// DELETE team
router.delete('/:id', async (req, res) => {
    try {
        const team = await Team.findByIdAndDelete(req.params.id);

        if (!team) {
            return res.status(404).json({ message: 'Team not found' });
        }

        // Emit socket event
        const io = req.app.get('io');
        io.emit('team:deleted', { teamId: req.params.id });

        res.json({ message: 'Team deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST reset all teams (for new auction)
router.post('/reset', async (req, res) => {
    try {
        const teams = await Team.find();

        for (const team of teams) {
            team.purse = team.initialPurse;
            team.players = [];
            await team.save();
        }

        const updatedTeams = await Team.find().populate('players');

        // Emit socket event
        const io = req.app.get('io');
        io.emit('teams:reset', updatedTeams);

        res.json({ message: 'All teams reset successfully', teams: updatedTeams });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
