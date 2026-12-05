import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from './models/User.js';
import Board from './models/Board.js';
import Workspace from './models/Workspace.js';
import { allowedOrigins } from './config/origins.js';

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
  cors: { origin: allowedOrigins() },
});

  // التحقق من الـ token قبل أي اتصال
  io.use(async (socket, next) => {
    try {
      const decoded = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) return next(new Error('Unauthorized'));
      socket.user = user;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    console.log('[socket] connected:', socket.user.email, socket.id);

    // آخر عملية (join/leave) لكل board، عشان نضمن الترتيب
    const pending = new Map();

    socket.on('board:join', (boardId) => {
      if (!mongoose.isValidObjectId(boardId)) return;

      const run = async () => {
        const board = await Board.findById(boardId);
        if (!board) return;
        const ws = await Workspace.findById(board.workspace);
        const isMember = ws?.members.some(
          (m) => m.user.toString() === socket.user._id.toString()
        );
        console.log('[socket] join:', socket.user.email, boardId, 'member:', !!isMember);
        if (isMember) socket.join(`board:${boardId}`);
      };

      // نخلي كل عمليات نفس الـ board تتنفذ بالترتيب
      const prev = pending.get(boardId) ?? Promise.resolve();
      pending.set(boardId, prev.then(run).catch((e) => console.error('[socket] join error', e)));
    });

    socket.on('board:leave', (boardId) => {
      const prev = pending.get(boardId) ?? Promise.resolve();
      pending.set(
        boardId,
        prev.then(() => {
          console.log('[socket] leave:', socket.user.email, boardId);
          socket.leave(`board:${boardId}`);
        })
      );
    });

    socket.on('disconnect', () => {
      console.log('[socket] disconnected:', socket.user.email, socket.id);
    });
  });

  return io;
};

// بنبعت لكل اللي في الـ room ما عدا اللي عمل التغيير (لو بعت socketId)
export const emitBoardUpdate = (boardId, event = 'board:updated', exceptSocketId) => {
  if (!io) return;
  const room = io.to(`board:${boardId}`);
  console.log('[socket] emit:', boardId, 'except:', exceptSocketId);
  (exceptSocketId ? room.except(exceptSocketId) : room).emit(event, { boardId });
};