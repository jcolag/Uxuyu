const assert = require('assert');
const Database = require('better-sqlite3');
const storePosts = require('../postcache');

const db = new Database(':memory:');

db.exec(
  'CREATE TABLE posts (url TEXT, timestamp INTEGER, text TEXT, version INTEGER)'
);
const sql = {
  check: db.prepare('SELECT timestamp, text, version FROM posts WHERE url = ?'),
  insert: db.prepare('INSERT INTO posts VALUES (?, ?, ?, ?)'),
};

function poll(url, entries) {
  const messages = entries.map(([time, message]) => ({
    date: new Date(time),
    message,
  }));

  storePosts({ data: { url, messages } }, sql);
}

function history(url, timestamp) {
  return db
    .prepare(
      'SELECT text, version FROM posts WHERE url = ? AND timestamp = ? ORDER BY version'
    )
    .raw()
    .all(url, timestamp);
}

try {
  poll('a', [
    [1, 'first'],
    [1, 'first'],
  ]);
  poll('a', [[1, 'first']]);
  assert.deepStrictEqual(history('a', 1), [['first', 1]]);

  poll('a', [
    [1, 'edited'],
    [1, 'first'],
  ]);
  assert.deepStrictEqual(history('a', 1), [
    ['first', 1],
    ['edited', 2],
    ['first', 3],
  ]);

  sql.insert.run('a', 2, 'latest', 3);
  sql.insert.run('a', 2, 'older', 1);
  poll('a', [[2, 'latest']]);
  assert.deepStrictEqual(history('a', 2), [
    ['older', 1],
    ['latest', 3],
  ]);

  poll('b', [[1, 'first']]);
  assert.deepStrictEqual(history('b', 1), [['first', 1]]);
} finally {
  db.close();
}
