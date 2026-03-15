import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';

async function startServer() {
  const app = express();
  const PORT = 3000;
  const httpServer = createServer(app);
  
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  // Socket.io logic
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join-board', (boardId) => {
      socket.join(boardId);
      console.log(`Socket ${socket.id} joined board ${boardId}`);
    });

    socket.on('leave-board', (boardId) => {
      socket.leave(boardId);
      console.log(`Socket ${socket.id} left board ${boardId}`);
    });

    // Cursor movement
    socket.on('cursor-move', (data) => {
      socket.to(data.boardId).emit('cursor-update', {
        userId: data.userId,
        userName: data.userName,
        x: data.x,
        y: data.y,
        color: data.color
      });
    });

    // Transient drawing (while dragging)
    socket.on('draw-update', (data) => {
      socket.to(data.boardId).emit('draw-update', data);
    });

    // Element update (e.g. moving shape)
    socket.on('element-update', (data) => {
      socket.to(data.boardId).emit('element-update', data);
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
      // We could broadcast disconnect to clean up cursors, but we'll rely on a timeout or explicit leave
    });
  });

  // API routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
