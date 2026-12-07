import { $, esc } from './dom';
import {
  answerAfterRemoving, grade, MAX_CHOICES, MIN_CHOICES, move, validateQuestion,
  type Answers, type GradedItem, type GradeResult, type Question,
} from './logic';

type View = 'Edit' | 'Take' | 'Result';

// ---- 状態（メモリのみ） ----
let nextId = 1;
let questions: Question[] = [
  { id: nextId++, text: '日本で一番高い山は？', choices: ['富士山', '北岳', '奥穂高岳', '槍ヶ岳'], answer: 0 },
  { id: nextId++, text: '1kmは何mですか？', choices: ['100m', '1000m', '10000m'], answer: 1 },
];
let editingId: number | null = null;   // 編集中の問題ID（null なら新規）
let draftChoices = ['', ''];             // フォームの選択肢
let draftAnswer = 0;
let takeIds: number[] = [];              // 今回受験する問題ID
let answers: Answers = {};
let lastResult: GradeResult | null = null;
let confirmedUnanswered = false;         // 未回答ありで「採点する」を一度押したか

const qText = $<HTMLTextAreaElement>('qText');
const choicesEl = $('choices');
const formError = $('formError');
const takeWarn = $('takeWarn');

// ---- 画面切り替え ----
function show(view: View): void {
  for (const v of ['Edit', 'Take', 'Result'] as const) {
    $('view' + v).hidden = v !== view;
    $('tab' + v).classList.toggle('active', v === view);
  }
  $<HTMLButtonElement>('tabResult').disabled = !lastResult;
  window.scrollTo(0, 0);
}
$('tabEdit').onclick = () => show('Edit');
$('tabTake').onclick = () => startTake(questions.map(q => q.id));
$('tabResult').onclick = () => show('Result');

// ---- 作成フォーム ----
function renderChoices(): void {
  choicesEl.innerHTML = draftChoices.map((c, i) => `
    <div class="choice-row">
      <input type="radio" name="correct" value="${i}" ${i === draftAnswer ? 'checked' : ''} aria-label="選択肢${i + 1}を正解にする">
      <input type="text" data-i="${i}" value="${esc(c)}" placeholder="選択肢 ${i + 1}">
      <button class="small danger" data-del="${i}" ${draftChoices.length <= MIN_CHOICES ? 'disabled' : ''} aria-label="削除">×</button>
    </div>`).join('');
  $<HTMLButtonElement>('addChoice').disabled = draftChoices.length >= MAX_CHOICES;
}
choicesEl.addEventListener('input', e => {
  const t = e.target as HTMLInputElement;
  if (t.dataset.i != null) draftChoices[+t.dataset.i] = t.value;
});
choicesEl.addEventListener('change', e => {
  const t = e.target as HTMLInputElement;
  if (t.name === 'correct') draftAnswer = +t.value;
});
choicesEl.addEventListener('click', e => {
  const d = (e.target as HTMLElement).dataset.del;
  if (d == null) return;
  draftChoices.splice(+d, 1);
  draftAnswer = answerAfterRemoving(draftAnswer, +d);
  renderChoices();
});
$('addChoice').onclick = () => {
  draftChoices.push('');
  renderChoices();
  choicesEl.querySelector<HTMLInputElement>(`[data-i="${draftChoices.length - 1}"]`)?.focus();
};

function resetForm(): void {
  editingId = null;
  qText.value = '';
  draftChoices = ['', ''];
  draftAnswer = 0;
  $('formTitle').textContent = '問題を追加';
  $('saveQ').textContent = '追加する';
  $('cancelEdit').hidden = true;
  formError.hidden = true;
  renderChoices();
}
$('cancelEdit').onclick = resetForm;

$('saveQ').onclick = () => {
  const errs = validateQuestion(qText.value, draftChoices, draftAnswer);
  if (errs.length) {
    formError.textContent = errs.join(' ');
    formError.hidden = false;
    return;
  }
  const data = { text: qText.value.trim(), choices: draftChoices.map(c => c.trim()), answer: draftAnswer };
  const editing = questions.find(q => q.id === editingId);
  if (editing) Object.assign(editing, data);
  else questions.push({ id: nextId++, ...data });
  resetForm();
  renderList();
};

function renderList(): void {
  $('qCount').textContent = questions.length + '問';
  $<HTMLButtonElement>('tabTake').disabled = questions.length === 0;
  if (!questions.length) {
    $('qList').innerHTML = '<p class="muted">まだ問題がありません。左のフォームから追加してください。</p>';
    return;
  }
  $('qList').innerHTML = questions.map((q, n) => `
    <div class="q-item">
      <div class="row between"><span class="muted small">第${n + 1}問</span>
        <span class="row">
          <button class="small" data-act="up" data-id="${q.id}" ${n === 0 ? 'disabled' : ''} aria-label="上へ">↑</button>
          <button class="small" data-act="down" data-id="${q.id}" ${n === questions.length - 1 ? 'disabled' : ''} aria-label="下へ">↓</button>
          <button class="small" data-act="edit" data-id="${q.id}">編集</button>
          <button class="small danger" data-act="del" data-id="${q.id}">削除</button>
        </span></div>
      <div class="q-text">${esc(q.text)}</div>
      <ol>${q.choices.map((c, i) => `<li class="${i === q.answer ? 'correct' : ''}">${esc(c)}${i === q.answer ? '（正解）' : ''}</li>`).join('')}</ol>
    </div>`).join('');
}
$('qList').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-act]');
  if (!b) return;
  const id = Number(b.dataset.id);
  const idx = questions.findIndex(q => q.id === id);
  const q = questions[idx];
  switch (b.dataset.act) {
    case 'edit':
      editingId = id;
      qText.value = q.text;
      draftChoices = [...q.choices];
      draftAnswer = q.answer;
      $('formTitle').textContent = '問題を編集';
      $('saveQ').textContent = '更新する';
      $('cancelEdit').hidden = false;
      formError.hidden = true;
      renderChoices();
      qText.focus();
      break;
    case 'del':
      if (!confirm('この問題を削除しますか？')) return;
      questions.splice(idx, 1);
      if (editingId === id) resetForm();
      break;
    case 'up': questions = move(questions, idx, -1); break;
    case 'down': questions = move(questions, idx, 1); break;
  }
  renderList();
});

// ---- 受験 ----
function startTake(ids: number[]): void {
  takeIds = ids.filter(id => questions.some(q => q.id === id));
  if (!takeIds.length) return;
  if ($<HTMLInputElement>('shuffleQuestions').checked) {
    for (let i = takeIds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [takeIds[i], takeIds[j]] = [takeIds[j], takeIds[i]];
    }
  }
  answers = {};
  confirmedUnanswered = false;
  $('takeTitle').textContent = takeIds.length < questions.length ? '誤答の再受験' : '受験';
  takeWarn.hidden = true;
  $('takeList').innerHTML = takeIds.map((id, n) => {
    const q = questions.find(q => q.id === id)!;
    return `<div class="take-q" data-id="${id}">
      <div class="q-text">第${n + 1}問　${esc(q.text)}</div>
      ${q.choices.map((c, i) => `<label class="opt"><input type="radio" name="q${id}" value="${i}"> ${esc(c)}</label>`).join('')}
    </div>`;
  }).join('');
  updateProgress();
  show('Take');
}
function updateProgress(): void {
  const meter = $<HTMLProgressElement>('answerMeter');
  meter.max = takeIds.length || 1;
  meter.value = Object.keys(answers).length;
  $('takeProgress').textContent = `回答済み ${Object.keys(answers).length} / ${takeIds.length}`;
}
$('takeList').addEventListener('change', e => {
  const input = e.target as HTMLInputElement;
  const box = input.closest<HTMLElement>('.take-q')!;
  answers[Number(box.dataset.id)] = +input.value;
  box.classList.remove('unanswered');
  updateProgress();
});

$('submit').onclick = () => {
  const missing = takeIds.filter(id => answers[id] == null);
  if (missing.length && !confirmedUnanswered) {
    document.querySelectorAll<HTMLElement>('.take-q').forEach(el =>
      el.classList.toggle('unanswered', missing.includes(Number(el.dataset.id))));
    takeWarn.textContent = `未回答が ${missing.length} 問あります。このまま採点する場合はもう一度「採点する」を押してください（未回答は不正解になります）。`;
    takeWarn.hidden = false;
    confirmedUnanswered = true;
    return;
  }
  showResult(grade(takeIds.map(id => questions.find(q => q.id === id)!), answers));
};

// ---- 結果 ----
function resultRow(i: GradedItem): string {
  const q = i.question;
  return `<div class="result-q">
    <div class="row"><span class="badge ${i.correct ? 'ok' : 'ng'}">${i.correct ? '正解' : '不正解'}</span><strong style="white-space:pre-wrap">${esc(q.text)}</strong></div>
    <div class="small" style="margin-top:4px">あなたの回答：${i.selected == null ? '<span class="muted">未回答</span>' : esc(q.choices[i.selected])}
    ${i.correct ? '' : `<br>正解：<strong style="color:var(--ok)">${esc(q.choices[q.answer])}</strong>`}</div></div>`;
}
function showResult(r: GradeResult): void {
  lastResult = r;
  $('score').textContent = `${r.correctCount} / ${r.total} 問正解（${r.score}点）`;
  $<HTMLButtonElement>('retryWrong').disabled = !r.wrong.length;
  $('wrongList').innerHTML = r.wrong.length ? r.wrong.map(resultRow).join('') : '<p class="notice ok">全問正解です！</p>';
  $('allList').innerHTML = r.items.map(resultRow).join('');
  show('Result');
}
$('retryAll').onclick = () => startTake(questions.map(q => q.id));
$('retryWrong').onclick = () => lastResult && startTake(lastResult.wrong.map(i => i.question.id));
$('backEdit').onclick = () => show('Edit');

resetForm();
renderList();
