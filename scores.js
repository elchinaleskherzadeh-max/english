const { Pool } = require('pg');

let pool;
const db = () =>
  (pool ||= new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 1,
  }));

const GAMES = ['quiz', 'scramble', 'match'];
const reply = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

exports.handler = async (event) => {
  try {
    if (event.httpMethod === 'POST') {
      const { player, game, score } = JSON.parse(event.body || '{}');
      const n = Number(score);
      if (!player || !GAMES.includes(game) || !Number.isFinite(n) || n < 0 || n > 1000) {
        return reply(400, { error: 'Yanlış məlumat' });
      }
      await db().query('insert into scores (player, game, score) values ($1, $2, $3)', [
        String(player).slice(0, 24),
        game,
        Math.round(n),
      ]);
      return reply(201, { ok: true });
    }

    const game = event.queryStringParameters && event.queryStringParameters.game;
    if (!GAMES.includes(game)) return reply(400, { error: 'Oyun tapılmadı' });
    const { rows } = await db().query(
      'select player, max(score) as score from scores where game = $1 group by player order by score desc limit 10',
      [game]
    );
    return reply(200, rows);
  } catch (e) {
    console.error(e);
    return reply(500, { error: 'Server xətası' });
  }
};
