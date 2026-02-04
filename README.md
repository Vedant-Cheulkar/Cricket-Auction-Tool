# Gharkul Premier League - Cricket Auction Tool 🏏

A real-time auction system for Tennis Cricket leagues, built with the MERN stack and Socket.IO.

## Features

### Auction Display (Public)
- IPL-style player showcase
- Real-time bid updates
- Team panels with purse tracking
- SOLD/UNSOLD animations
- Recently sold feed
- Fullscreen mode

### Admin Panel
- **Player Management**: Create, edit, delete, import from Excel/CSV
- **Team Management**: Create teams, set purse, track players
- **Auction Control**: 
  - Select next player
  - Place bids for teams
  - Mark SOLD/UNSOLD
  - Undo last action
  - Reset auction

## Tech Stack

- **MongoDB** - Database
- **Express.js** - Backend framework
- **React.js** - Frontend
- **Node.js** - Server runtime
- **Socket.IO** - Real-time communication

## Getting Started

### Prerequisites
- Node.js (v16+)
- MongoDB (local or Atlas)

### Installation

1. **Install server dependencies:**
```bash
cd server
npm install
```

2. **Install client dependencies:**
```bash
cd client
npm install
```

3. **Configure environment:**
Edit `server/.env`:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/gharkul-premier-league
```

### Running the Application

1. **Start MongoDB** (if local)

2. **Start the server:**
```bash
cd server
npm run dev
```

3. **Start the client (new terminal):**
```bash
cd client
npm start
```

4. **Access the app:**
   - Home: http://localhost:3000
   - Admin Panel: http://localhost:3000/admin
   - Auction Display: http://localhost:3000/display

## Usage Flow

1. **Setup Teams** - Go to Admin > Teams and create your teams
2. **Add Players** - Go to Admin > Players and add/import players
3. **Start Auction** - Go to Admin > Auction Control
4. **Display** - Open `/display` on your projector/TV
5. **Run Auction** - Select players, place bids, mark as sold/unsold

## API Endpoints

### Players
- `GET /api/players` - Get all players
- `POST /api/players` - Create player
- `POST /api/players/import` - Import from Excel/CSV
- `PUT /api/players/:id` - Update player
- `DELETE /api/players/:id` - Delete player

### Teams
- `GET /api/teams` - Get all teams
- `POST /api/teams` - Create team
- `PUT /api/teams/:id` - Update team
- `DELETE /api/teams/:id` - Delete team

### Auction
- `GET /api/auction/state` - Get auction state
- `POST /api/auction/start` - Start auction
- `POST /api/auction/next-player` - Select player
- `POST /api/auction/bid` - Place bid
- `POST /api/auction/sell` - Mark as sold
- `POST /api/auction/unsold` - Mark as unsold
- `POST /api/auction/undo` - Undo last action

## Socket.IO Events

### Server → Client
- `player:updated` - Player data changed
- `bid:updated` - New bid placed
- `player:sold` - Player sold
- `player:unsold` - Player unsold
- `team:updated` - Team data changed
- `auction:status` - Auction status changed

## Excel Import Format

Your Excel/CSV should have these columns:
| Name | Role | BasePrice |
|------|------|-----------|
| John Doe | Batsman | 500000 |
| Jane Smith | Bowler | 300000 |

## License

MIT
