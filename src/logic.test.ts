import { describe, expect, it } from 'vitest';
import { answerAfterRemoving, grade, move, validateQuestion, type Question } from './logic';

const qs: Question[] = [
  { id: 1, text: 'Q1', choices: ['a', 'b'], answer: 0 },
  { id: 2, text: 'Q2', choices: ['a', 'b', 'c'], answer: 2 },
  { id: 3, text: 'Q3', choices: ['a', 'b'], answer: 1 },
];

describe('grade', () => {
  it('正解数・点数・誤答を返す', () => {
    const r = grade(qs, { 1: 0, 2: 1, 3: 1 });
    expect(r.correctCount).toBe(2);
    expect(r.total).toBe(3);
    expect(r.score).toBe(67);
    expect(r.wrong.map(w => w.question.id)).toEqual([2]);
  });
  it('未回答は不正解で selected は null', () => {
    const r = grade(qs, { 1: 0 });
    expect(r.correctCount).toBe(1);
    expect(r.items[1]).toMatchObject({ selected: null, correct: false });
  });
  it('問題が0問なら0点', () => {
    expect(grade([], {}).score).toBe(0);
  });
});

describe('validateQuestion', () => {
  it('正しい入力ならエラーなし', () => {
    expect(validateQuestion('問題', ['A', 'B'], 1)).toEqual([]);
  });
  it('空の問題文・空の選択肢を検出する', () => {
    expect(validateQuestion(' ', ['A', ' '], 0)).toEqual(['問題文を入力してください。', '空の選択肢があります。']);
  });
  it('前後の空白を無視して重複を検出する', () => {
    expect(validateQuestion('問題', ['A', ' A '], 0)).toEqual(['同じ選択肢が重複しています。']);
  });
  it('選択肢が足りない・正解が範囲外を検出する', () => {
    expect(validateQuestion('問題', ['A'], 3)).toHaveLength(2);
  });
});

describe('answerAfterRemoving', () => {
  it('正解より前を消すと1つ詰める', () => expect(answerAfterRemoving(2, 0)).toBe(1));
  it('正解より後を消しても変わらない', () => expect(answerAfterRemoving(1, 3)).toBe(1));
  it('正解そのものを消すと先頭にする', () => expect(answerAfterRemoving(2, 2)).toBe(0));
});

describe('move', () => {
  it('要素を入れ替えた新しい配列を返す', () => {
    const a = [1, 2, 3];
    expect(move(a, 0, 1)).toEqual([2, 1, 3]);
    expect(a).toEqual([1, 2, 3]);
  });
  it('端からはみ出す移動は何もしない', () => {
    expect(move([1, 2], 0, -1)).toEqual([1, 2]);
    expect(move([1, 2], 1, 1)).toEqual([1, 2]);
  });
});
