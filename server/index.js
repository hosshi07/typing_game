import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_DIR = path.join(__dirname, 'data');
const RANKING_FILE = path.join(DATA_DIR, 'rankings.json');

// 受け付ける難易度（src/data/config.ts の DIFFICULTIES と合わせる）
const DIFFICULTIES = ['easy', 'normal', 'hard'];
const MAX_NAME_LENGTH = 15;
const MAX_SCORE = 1_000_000;
const MAX_ENTRIES = 10;
const DEFAULT_NAME = 'ゲスト';

app.use(cors());
app.use(express.json({ limit: '1kb' }));

// ---- 入力検証 ----

function isValidDifficulty(difficulty) {
  return DIFFICULTIES.includes(difficulty);
}

// スコアは「正しく打ったキー数 × 10」なので 10 の倍数の正の整数のみ許可
function isValidScore(score) {
  return Number.isInteger(score) && score > 0 && score <= MAX_SCORE && score % 10 === 0;
}

function normalizeName(name) {
  if (typeof name !== 'string') return DEFAULT_NAME;
  // 制御文字を除去し、前後の空白を削ってから文字数（コードポイント単位）を制限
  // eslint-disable-next-line no-control-regex
  const cleaned = name.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  const limited = Array.from(cleaned).slice(0, MAX_NAME_LENGTH).join('');
  return limited || DEFAULT_NAME;
}

function isValidEntry(entry) {
  return (
    entry !== null &&
    typeof entry === 'object' &&
    typeof entry.id === 'string' &&
    typeof entry.name === 'string' &&
    Number.isFinite(entry.score) &&
    typeof entry.date === 'string'
  );
}

// ファイルから読んだデータを、既知の難易度・正しい形式のエントリだけに整える
function sanitizeRankings(raw) {
  const result = {};
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return result;
  for (const difficulty of DIFFICULTIES) {
    if (Object.hasOwn(raw, difficulty) && Array.isArray(raw[difficulty])) {
      result[difficulty] = raw[difficulty].filter(isValidEntry);
    }
  }
  return result;
}

// ---- データの読み書き ----

async function getRankingsData() {
  let text;
  try {
    text = await fs.readFile(RANKING_FILE, 'utf-8');
  } catch (error) {
    if (error.code === 'ENOENT') return {}; // ファイルがない場合は空で開始
    throw error;
  }

  try {
    return sanitizeRankings(JSON.parse(text));
  } catch (error) {
    // 壊れたファイルを次の保存で上書きして失わないよう、退避してから空で再開する
    const backupFile = RANKING_FILE.replace(/\.json$/, `.corrupt-${Date.now()}.json`);
    await fs.rename(RANKING_FILE, backupFile);
    console.error(`Rankings file was corrupted. Moved to ${backupFile}:`, error);
    return {};
  }
}

// 一時ファイルに書いてから置き換えることで、書き込み途中の中断でファイルが壊れないようにする
async function saveRankingsData(data) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${RANKING_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tmpFile, RANKING_FILE);
}

// ファイルへのアクセスを1件ずつ順番に実行し、同時登録による上書き消失を防ぐ
let queue = Promise.resolve();
function withFileLock(task) {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

// ---- API ----

// 難易度別のランキング取得API
app.get('/api/ranking/:difficulty', async (req, res) => {
  const { difficulty } = req.params;
  if (!isValidDifficulty(difficulty)) {
    return res.status(400).json({ error: 'Unknown difficulty' });
  }

  try {
    const allRankings = await withFileLock(getRankingsData);
    res.json(allRankings[difficulty] ?? []);
  } catch (error) {
    console.error('Failed to read rankings:', error);
    res.status(500).json({ error: 'Failed to read rankings' });
  }
});

// 新規スコアの登録API
app.post('/api/ranking/:difficulty', async (req, res) => {
  const { difficulty } = req.params;
  if (!isValidDifficulty(difficulty)) {
    return res.status(400).json({ error: 'Unknown difficulty' });
  }

  const body = req.body !== null && typeof req.body === 'object' ? req.body : {};
  const { name, score } = body;

  if (!isValidScore(score)) {
    return res.status(400).json({ error: 'Invalid score' });
  }

  const newEntry = {
    id: crypto.randomUUID(),
    name: normalizeName(name),
    score,
    date: new Date().toISOString(),
  };

  try {
    const result = await withFileLock(async () => {
      const allRankings = await getRankingsData();
      const currentRanking = [...(allRankings[difficulty] ?? []), newEntry];
      currentRanking.sort((a, b) => b.score - a.score);

      // 今回のスコアの順位（トップ10圏外なら MAX_ENTRIES より大きい値になる）
      const rank = currentRanking.findIndex(e => e.id === newEntry.id) + 1;
      const top = currentRanking.slice(0, MAX_ENTRIES);
      allRankings[difficulty] = top;

      await saveRankingsData(allRankings);
      return { ranking: top, entryId: newEntry.id, rank };
    });

    res.json(result);
  } catch (error) {
    console.error('Failed to save rankings:', error);
    res.status(500).json({ error: 'Failed to save rankings' });
  }
});

// 本番環境用: Viteでビルドされた静的ファイルを配信する
const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath));

// API以外のすべてのリクエストをindex.htmlにフォールバック（SPAルーティング用）
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
});
