export interface Question {
  id: number;
  text: string;
  choices: string[];
  /** 正解の選択肢のインデックス */
  answer: number;
}

/** 問題IDごとに選んだ選択肢のインデックス（未回答は含めない） */
export type Answers = Record<number, number>;

export interface GradedItem {
  question: Question;
  /** 選んだ選択肢のインデックス。未回答は null */
  selected: number | null;
  correct: boolean;
}

export interface GradeResult {
  items: GradedItem[];
  correctCount: number;
  total: number;
  /** 100点満点の点数（四捨五入） */
  score: number;
  wrong: GradedItem[];
}

export const MIN_CHOICES = 2;
export const MAX_CHOICES = 8;

/** 問題のフォーム入力を検証する。問題があればメッセージの配列を返す */
export function validateQuestion(text: string, choices: string[], answer: number): string[] {
  const errs: string[] = [];
  const trimmed = choices.map(c => c.trim());
  if (!text.trim()) errs.push('問題文を入力してください。');
  if (trimmed.length < MIN_CHOICES) errs.push(`選択肢は${MIN_CHOICES}つ以上必要です。`);
  if (trimmed.some(c => !c)) errs.push('空の選択肢があります。');
  else if (new Set(trimmed).size !== trimmed.length) errs.push('同じ選択肢が重複しています。');
  if (!(answer >= 0 && answer < trimmed.length)) errs.push('正解を選んでください。');
  return errs;
}

/** 回答を正解と照合して採点する。未回答は不正解として扱う */
export function grade(questions: Question[], answers: Answers): GradeResult {
  const items = questions.map(question => {
    const selected = answers[question.id] ?? null;
    return { question, selected, correct: selected === question.answer };
  });
  const correctCount = items.filter(i => i.correct).length;
  const total = items.length;
  return {
    items,
    correctCount,
    total,
    score: total ? Math.round(correctCount / total * 100) : 0,
    wrong: items.filter(i => !i.correct),
  };
}

/** 選択肢を削除したとき、正解のインデックスがずれないよう調整する */
export function answerAfterRemoving(answer: number, removed: number): number {
  if (answer === removed) return 0;
  return answer > removed ? answer - 1 : answer;
}

/** 配列の要素を1つ上（-1）または下（+1）へ移動した新しい配列を返す */
export function move<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const j = index + delta;
  if (j < 0 || j >= list.length) return list;
  const copy = [...list];
  [copy[index], copy[j]] = [copy[j], copy[index]];
  return copy;
}
