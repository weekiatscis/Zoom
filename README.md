# Zoom Clone

A full-featured video conferencing application built with React, Node.js, and WebRTC that replicates Zoom's core functionality and interface.

## Features

- 🎥 Real-time video and audio communication
- 🖥️ Screen sharing
- 💬 Real-time chat
- 👥 Multiple participant support
- 🎨 Zoom-like user interface
- 🎛️ Audio/video controls (mute, camera toggle)
- 📊 Gallery and speaker views
- 🚪 Create and join meetings with meeting IDs

## Tech Stack

### Frontend
- React 18
- TypeScript
- WebRTC
- Socket.io Client
- Styled Components / CSS Modules

### Backend
- Node.js
- Express
- Socket.io
- TypeScript

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Zoom
```

2. Install dependencies:
```bash
npm run install:all
```

### Running the Application

#### Development Mode
```bash
npm run dev
```

This will start both the client (http://localhost:5173) and server (http://localhost:3001) concurrently.

#### Production Build
```bash
npm run build
npm start
```

## Project Structure

```
zoom-clone/
├── client/          # React frontend application
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── hooks/        # Custom React hooks
│   │   ├── services/     # WebRTC and Socket.io services
│   │   ├── types/        # TypeScript type definitions
│   │   └── utils/        # Utility functions
│   └── package.json
├── server/          # Node.js backend server
│   ├── src/
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   └── socket/       # Socket.io handlers
│   └── package.json
└── package.json     # Root package.json
```

## Usage

1. Open the application in your browser
2. Create a new meeting or join an existing one with a meeting ID
3. Allow camera and microphone permissions
4. Enjoy your video call!

## License

MIT
