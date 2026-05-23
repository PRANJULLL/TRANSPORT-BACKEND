const express = require('express');
const http = require('http');
const socketio = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');

// Load configurations
dotenv.config();

const connectDB = require('./config/db');
const { startGpsSimulation } = require('./services/gpsSimulator');

// Initialize database connection
connectDB();

const app = express();
const server = http.createServer(app);

// Configure Socket.io server
const io = socketio(server, {
  cors: {
    origin: '*', // Allow connection from Vite local dashboard
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Make socket.io globally accessible
global.io = io;

// Setup security & parsing middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(mongoSanitize());

// Basic rate limiting to protect endpoints
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP, please try again after 15 minutes',
});
app.use('/api/', limiter);

// Mount API routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/vehicles', require('./routes/vehicleRoutes'));
app.use('/api/drivers', require('./routes/driverRoutes'));
app.use('/api/shipments', require('./routes/shipmentRoutes'));
app.use('/api/fuel', require('./routes/fuelRoutes'));
app.use('/api/maintenance', require('./routes/maintenanceRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));

// Basic health check route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', message: 'Transport Management Backend Running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

// Configure Socket.io connections
io.on('connection', (socket) => {
  console.log(`[Socket.io] New client connection established: ${socket.id}`);

  socket.on('joinRoom', (room) => {
    socket.join(room);
    console.log(`[Socket.io] Client ${socket.id} joined room: ${room}`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}`);
  });
});

// Start the real-time GPS simulation
startGpsSimulation(io);

// Launch server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server executing in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
