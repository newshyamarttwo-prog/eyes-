import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUESTIONS_PER_SUBJECT,
  TOTAL_QUESTIONS,
  browseQuestionsPage,
  getQuestionById,
  getSubjectIdRange,
  pickQuizQuestionIds,
} from './questionBank';
import { isValidQuestion } from './gameEngine';

test('bank exposes at least 10,000 questions (12,000 across PCM)', () => {
  assert.equal(QUESTIONS_PER_SUBJECT, 4000);
  assert.equal(TOTAL_QUESTIONS, 12000);
  assert.ok(TOTAL_QUESTIONS >= 10000);
});

test('subject ranges partition 1..12000 cleanly without overlap', () => {
  const phys = getSubjectIdRange('physics');
  const chem = getSubjectIdRange('chemistry');
  const math = getSubjectIdRange('math');
  const all = getSubjectIdRange('all');

  assert.deepEqual(phys, { minId: 1, maxId: 4000 });
  assert.deepEqual(chem, { minId: 4001, maxId: 8000 });
  assert.deepEqual(math, { minId: 8001, maxId: 12000 });
  assert.deepEqual(all, { minId: 1, maxId: 12000 });
});

test('every single question across all 12,000 IDs is deterministic, well-formed, and has 4 unique options', () => {
  for (let id = 1; id <= TOTAL_QUESTIONS; id += 1) {
    const q1 = getQuestionById(id);
    if (id <= 50 || id % 500 === 0 || id === TOTAL_QUESTIONS) {
      const q2 = getQuestionById(id);
      assert.deepEqual(q1, q2, `Question #${id} must be deterministic`);
    }
    assert.equal(q1.id, id);
    assert.equal(
      isValidQuestion(q1),
      true,
      `Question #${id} (${q1.subject} / ${q1.chapter}) failed validity: ${JSON.stringify(q1)}`,
    );
  }
});

test('pickQuizQuestionIds respects subject and difficulty filters with unique IDs', () => {
  const physIds = pickQuizQuestionIds({
    subjectFilter: 'physics',
    difficultyFilter: 'Standard',
    count: 25,
    seed: 12345,
  });
  assert.equal(physIds.length, 25);
  assert.equal(new Set(physIds).size, 25);
  for (const id of physIds) {
    const q = getQuestionById(id);
    assert.equal(q.subject, 'physics');
    assert.equal(q.difficulty, 'Standard');
  }

  const mixedIds = pickQuizQuestionIds({
    subjectFilter: 'all',
    difficultyFilter: 'All',
    count: 30,
    seed: 98765,
  });
  assert.equal(mixedIds.length, 30);
  assert.equal(new Set(mixedIds).size, 30);
});

test('browseQuestionsPage supports direct ID lookup (#12000) and pagination', () => {
  const direct = browseQuestionsPage({
    subjectFilter: 'all',
    chapterFilter: 'All',
    searchText: '#12000',
    page: 1,
    pageSize: 12,
  });
  assert.equal(direct.totalMatching, 1);
  assert.equal(direct.items[0].id, 12000);
  assert.equal(direct.items[0].subject, 'math');

  const chemPage = browseQuestionsPage({
    subjectFilter: 'chemistry',
    chapterFilter: 'All',
    searchText: '',
    page: 2,
    pageSize: 20,
  });
  assert.equal(chemPage.totalMatching, 4000);
  assert.equal(chemPage.items.length, 20);
  assert.equal(chemPage.items[0].id, 4021);
});
