const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const xlsx = require('xlsx');
const Player = require('../models/Player');

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/players/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (file.fieldname === 'photo') {
            if (!file.mimetype.startsWith('image/')) {
                return cb(new Error('Only image files are allowed'));
            }
        }
        if (file.fieldname === 'file') {
            const ext = path.extname(file.originalname).toLowerCase();
            if (!['.xlsx', '.xls', '.csv'].includes(ext)) {
                return cb(new Error('Only Excel/CSV files are allowed'));
            }
        }
        cb(null, true);
    }
});

// GET all players
router.get('/', async (req, res) => {
    try {
        const { status, role } = req.query;
        const filter = {};
        if (status) filter.status = status;
        if (role) filter.role = role;

        const players = await Player.find(filter).populate('soldToTeamId').sort({ createdAt: -1 });
        res.json(players);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET single player
router.get('/:id', async (req, res) => {
    try {
        const player = await Player.findById(req.params.id).populate('soldToTeamId');
        if (!player) {
            return res.status(404).json({ message: 'Player not found' });
        }
        res.json(player);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST create player
router.post('/', upload.single('photo'), async (req, res) => {
    try {
        const { name, role, basePrice } = req.body;

        const playerData = {
            name,
            role,
            basePrice: Number(basePrice),
            photo: req.file ? `/uploads/players/${req.file.filename}` : ''
        };

        const player = new Player(playerData);
        await player.save();

        // Emit socket event
        const io = req.app.get('io');
        io.emit('player:created', player);

        res.status(201).json(player);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// POST import players from Excel/CSV
router.post('/import', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'Please upload a file' });
        }

        const workbook = xlsx.readFile(req.file.path);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = xlsx.utils.sheet_to_json(worksheet);

        const players = [];
        for (const row of data) {
            const playerData = {
                name: row.Name || row.name,
                role: row.Role || row.role,
                basePrice: Number(row.BasePrice || row.basePrice || row['Base Price']),
                photo: ''
            };

            if (playerData.name && playerData.role && playerData.basePrice) {
                const player = new Player(playerData);
                await player.save();
                players.push(player);
            }
        }

        // Emit socket event
        const io = req.app.get('io');
        io.emit('players:imported', players);

        res.json({
            message: `Successfully imported ${players.length} players`,
            players
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// PUT update player
router.put('/:id', upload.single('photo'), async (req, res) => {
    try {
        const { name, role, basePrice } = req.body;
        const updateData = { name, role, basePrice: Number(basePrice) };

        if (req.file) {
            updateData.photo = `/uploads/players/${req.file.filename}`;
        }

        const player = await Player.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!player) {
            return res.status(404).json({ message: 'Player not found' });
        }

        // Emit socket event
        const io = req.app.get('io');
        io.emit('player:updated', { player });

        res.json(player);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// DELETE player
router.delete('/:id', async (req, res) => {
    try {
        const player = await Player.findByIdAndDelete(req.params.id);

        if (!player) {
            return res.status(404).json({ message: 'Player not found' });
        }

        // Emit socket event
        const io = req.app.get('io');
        io.emit('player:deleted', { playerId: req.params.id });

        res.json({ message: 'Player deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST reset all players (for new auction)
router.post('/reset', async (req, res) => {
    try {
        await Player.updateMany({}, {
            status: 'upcoming',
            currentBid: 0,
            soldToTeamId: null,
            soldPrice: 0
        });

        const players = await Player.find();

        // Emit socket event
        const io = req.app.get('io');
        io.emit('players:reset', players);

        res.json({ message: 'All players reset successfully', players });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
