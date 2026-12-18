require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const app = express();

const port = process.env.PORT || 3000;

app.set('trust proxy', true);
app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static('public'));

const users = new Map();
const exercisesByUser = new Map();

function parseDate(value) {
  if (!value) return new Date();
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

app.get('/', function (req, res) {
  res.sendFile(__dirname + '/views/index.html');
});

app.post('/api/users', function (req, res) {
  const username = (req.body.username || '').trim();
  if (!username) {
    return res.status(400).json({ error: 'username is required' });
  }

  const _id = crypto.randomBytes(12).toString('hex');
  const user = { username, _id };

  users.set(_id, user);
  exercisesByUser.set(_id, []);

  res.json(user);
});

app.get('/api/users', function (req, res) {
  res.json(Array.from(users.values()));
});

app.post('/api/users/:_id/exercises', function (req, res) {
  const user = users.get(req.params._id);
  if (!user) {
    return res.status(404).json({ error: 'user not found' });
  }

  const description = String(req.body.description || '').trim();
  const duration = Number(req.body.duration);
  const dateObj = parseDate(req.body.date);

  if (!description || Number.isNaN(duration) || !dateObj) {
    return res.status(400).json({ error: 'invalid exercise input' });
  }

  const exerciseEntry = {
    description,
    duration,
    date: dateObj.toDateString()
  };

  exercisesByUser.get(user._id).push(exerciseEntry);

  res.json({
    username: user.username,
    description: exerciseEntry.description,
    duration: exerciseEntry.duration,
    date: exerciseEntry.date,
    _id: user._id
  });
});

app.get('/api/users/:_id/logs', function (req, res) {
  const user = users.get(req.params._id);
  if (!user) {
    return res.status(404).json({ error: 'user not found' });
  }

  let log = exercisesByUser.get(user._id) || [];

  const fromDate = req.query.from ? new Date(req.query.from) : null;
  const toDate = req.query.to ? new Date(req.query.to) : null;
  const limit = req.query.limit ? Number(req.query.limit) : null;

  if (fromDate && !isNaN(fromDate.getTime())) {
    log = log.filter((item) => new Date(item.date) >= fromDate);
  }

  if (toDate && !isNaN(toDate.getTime())) {
    log = log.filter((item) => new Date(item.date) <= toDate);
  }

  if (limit && !Number.isNaN(limit) && limit > 0) {
    log = log.slice(0, limit);
  }

  res.json({
    username: user.username,
    count: log.length,
    _id: user._id,
    log: log.map((item) => ({
      description: item.description,
      duration: item.duration,
      date: item.date
    }))
  });
});

app.listen(port, function () {
  console.log('Your app is listening on port ' + port);
});
