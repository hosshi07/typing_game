export type Difficulty = {
  id: string;
  name: string;
  timeLimit: number; // 秒単位
};

export type Word = {
  display: string;
  reading: string;
};

export const DIFFICULTIES: Difficulty[] = [
  { id: 'easy', name: 'えもり', timeLimit: 60 },
  { id: 'normal', name: 'スーパーえもり', timeLimit: 120 },
  { id: 'hard', name: 'ハイパーえもり', timeLimit: 180 },
];

export const WORDS: Record<string, Word[]> = {
  easy: [
    { display: "えもり", reading: "えもり" },
    { display: "理由がない", reading: "りゆうがない" },
    { display: "認識が違う", reading: "にんしきがちがう" },
    { display: "ワンツーマン", reading: "わんつーまん" },
    { display: "どうにもならない", reading: "どうにもならない" },
    { display: "ロボット", reading: "ろぼっと" },
    { display: "クローズアーム", reading: "くろーずあーむ" },
    { display: "アットホーム", reading: "あっとほーむ" },
    { display: "ルールの穴", reading: "るーるのあな" },
    { display: "口を開けば", reading: "くちをひらけば" },
    { display: "日本酒", reading: "にほんしゅ" },
    { display: "飲み込む", reading: "のみこむ" },
    { display: "リキュール", reading: "りきゅーる" },
    { display: "組織が腐る", reading: "そしきがくさる" }
  ],
  normal: [
    { display: "資格がない", reading: "しかくがない" },
    { display: "バッテリーパーン", reading: "ばってりーぱーん" },
    { display: "あなたほんとうにすごいよ", reading: "あなたほんとうにすごいよ" },
    { display: "横領力学", reading: "おうりょうりきがく" },
    { display: "知ろうとしない心構え", reading: "しろうとしないこころがまえ" },
    { display: "基盤が膨らんでる", reading: "きばんがふくらんでる" },
    { display: "イケメン依存症", reading: "いけめんいぞんしょう" },
    { display: "そうやっておいていくんだ", reading: "そうやっておいていくんだ" },
    { display: "仲間はずれにするんだ", reading: "なかまはずれにするんだ" },
    { display: "dの一族", reading: "dのいちぞく" },
    { display: "人間の補集合", reading: "にんげんのほしゅうごう" },
    { display: "劇場型詐欺師", reading: "げきじょうがたさぎし" },
    { display: "上下左右盲", reading: "じょうげさゆうもう" },
    { display: "先延ばしの天才", reading: "さきのばしのてんさい" },
    { display: "栞をなしとよむ", reading: "しおりをなしとよむ" },
    { display: "占いがすべて", reading: "うらないがすべて" },
    { display: "再々再折衝", reading: "さいさいさいせっしょう" },
    { display: "再々再セッション", reading: "さいさいさいせっしょん" },
    { display: "なんか面白いことないかな", reading: "なんかおもしろいことないかな" },
    { display: "計画書の計画書", reading: "けいかくしょのけいかくしょ" },
    { display: "生産性のない会話", reading: "せいさんせいのないかいわ" },
    { display: "計画書の後に全体設計", reading: "けいかくしょのあとにぜんたいせっけい" },
    { display: "あっそ行ってきたら", reading: "あっそいってきたら" },
    { display: "勧誘失敗作", reading: "かんゆうしっぱいさく" },
    { display: "稚児をようじと読む", reading: "ちごをようじとよむ" },
    { display: "エンジニアだもん", reading: "えんじにあだもん" },
    { display: "ロボティックス", reading: "ろぼてぃっくす" },
    { display: "dの前日", reading: "dのぜんじつ" },
    { display: "事変ネキ", reading: "じへんねき" },
    { display: "二枚舌外交の破綻", reading: "にまいじたがいこうのはたん" },
    { display: "ロボカップは祭りだ", reading: "ろぼかっぷはまつりだ" },
    { display: "砂丘をさおかとよむ", reading: "さきゅうをさおかとよむ" }
 
  ],
  hard: [
    { display: "崖っぷちを大好きになりたい", reading: "がけっぷちをだいすきになりたい" },
    { display: "やっぱカチャカ", reading: "やっぱかちゃか" },
    { display: "喧嘩を売るならこっちも買うけど", reading: "けんかをうるならこっちもかうけど" },
    { display: "魔改造トーマス", reading: "まかいぞうとーます" },
    { display: "業界狭いな", reading: "ぎょうかいせまいな" },
    { display: "論点をずらしている", reading: "ろんてんをずらしている" },
    { display: "技術者倫理の失敗作", reading: "ぎじゅつしゃりんりのしっぱいさく" },
    { display: "月がきれいですねどの月ですか", reading: "つきがきれいですねどのつきですか" },
    { display: "何もしてないけどヒューズが飛んだ", reading: "なにもしてないけどひゅーずがとんだ" },
    { display: "コンセントの極性変えちゃうぞ", reading: "こんせんとのきょくせいかえちゃうぞ" },
    { display: "これはヒヤリハット案件だな", reading: "これはひやりはっとあんけんだな" },
    { display: "こいつ京都人だから", reading: "こいつきょうとじんだから" },
    { display: "ほんとにたいへんおもしろい", reading: "ほんとにたいへんおもしろい" },
    { display: "かわいそうかわにいそう", reading: "かわいそうかわにいそう" },
    { display: "生涯憐みの令", reading: "しょうがいあわれみのれい" },
    { display: "メンヘラなaiと共依存になりたい", reading: "めんへらなaiときょういぞんになりたい" }
  ],
};

// 難易度IDから設定を取得（不明なIDの場合は normal）
export function getDifficulty(id: string): Difficulty {
  return DIFFICULTIES.find(d => d.id === id) ?? DIFFICULTIES[1];
}

// 難易度ごとの出題単語リスト（normal は easy を、hard は normal を含む）
export function getWordsForDifficulty(id: string): Word[] {
  switch (id) {
    case 'easy':
      return WORDS.easy;
    case 'hard':
      return [...WORDS.normal, ...WORDS.hard];
    case 'normal':
    default:
      return [...WORDS.easy, ...WORDS.normal];
  }
}
