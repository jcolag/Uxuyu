module.exports = function storePosts(contents, postSql) {
  const { url, messages } = contents.data;
  const latest = new Map();

  for (const row of postSql.check.all(url)) {
    const previous = latest.get(row.timestamp);

    if (!previous || row.version > previous.version) {
      latest.set(row.timestamp, row);
    }
  }

  for (const message of messages) {
    const timestamp = message.date.valueOf();
    const previous = latest.get(timestamp);

    if (!previous || previous.text !== message.message) {
      const version = previous ? previous.version + 1 : 1;

      postSql.insert.run(url, timestamp, message.message, version);
      latest.set(timestamp, { text: message.message, version });
    }
  }
};
