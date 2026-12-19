import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import authRoutes from './routes/auth.routes.js';
import workspaceRoutes from './routes/workspace.routes.js';
import boardRoutes from './routes/board.routes.js';
import { notFound, errorHandler } from './middleware/error.js';
import { allowedOrigins } from './config/origins.js';
import assistantRoutes from './routes/assistant.routes.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins(),
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Socket-Id'],
  })
);
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/boards', boardRoutes);
app.use('/api/assistant', assistantRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;