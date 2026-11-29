const express = require('express');
const cors = require('cors');
require('dotenv').config();

const apiRoutes = require('./routes');

const app = express();
const PORT = process.env.PORT || 9999;

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
app.use('/api', apiRoutes);

// Fallback 404 cho API
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint không tồn tại.' });
});

// Error handling middleware tổng quát
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'Đã xảy ra lỗi máy chủ nội bộ.' });
});

app.listen(PORT, () => {
  console.log(`Credit-store backend server listening on http://localhost:${PORT}`);
});
