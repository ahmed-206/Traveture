import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import qs from 'qs';
import cookieParser from 'cookie-parser';
import userRoutes from './routes/userRoutes.js';
import tourRoutes from './routes/tourRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import favoriteRoutes from './routes/favoriteRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import jobsRoutes from './routes/jobsRoutes.js';
import path from 'path';
import { fileURLToPath } from 'url';
import AppError from './utils/appError.js';
import globalErrorHandler from './middleware/errorHandler.js';
import { handleStripeWebhook } from './controllers/webhookController.js';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();

app.set('query parser', 'extended');

app.use((req, res, next) => {
  const i = req.originalUrl.indexOf('?');
  const parsed = qs.parse(i === -1 ? '' : req.originalUrl.slice(i + 1));
  Object.defineProperty(req, 'query', {
    value: parsed,
    writable: true,
    configurable: true,
    enumerable: true,
  });
  next();
});
app.use(express.static(path.join(__dirname, 'public')));
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

app.use(cookieParser());
const allowedOrigins = [
  'http://localhost:5173',
  process.env.CLIENT_URL,
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : null,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  }),
);

// Health Check
app.get('/health', async (req, res) => {
  try {
    // Check MongoDB connection state
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        status: 'error',
        database: 'disconnected',
      });
    }

    // Check if MongoDB is responding
    await mongoose.connection.db.admin().ping();

    return res.status(200).json({
      status: 'ok',
      database: 'connected',
    });

  } catch (error) {
    return res.status(503).json({
      status: 'error',
      database: 'unavailable',
    });
  }
});


app.post(
  '/api/v1/stripe/webhook',
  express.raw({ type: 'application/json' }),
  handleStripeWebhook,
);
app.use(express.json());

app.use('/api/v1/users', userRoutes);
app.use('/api/v1/tours', tourRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/favorites', favoriteRoutes);
app.use('/api/v1/bookings', bookingRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/stats', statsRoutes);
app.use('/api/v1/internal/jobs', jobsRoutes);
app.all('/{*any}', (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

app.use(globalErrorHandler);

export default app;
