import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceSessionQuestion,
  calculateAnswerPoints,
  computeAccuracyPercent,
  createQuizSession,
  formatTimerSeconds,
  getSubjectCountsInHistory,
  submitSessionAnswer,
} from './gameEngine';

test('calculateAnswerPoints scales with streak and difficulty and returns 0 when incorrect', () => {
  assert.equal(
    calculateAnswerPoints({
      isCorrect: false,
      nextStreak: 0,
      difficulty: 'Competitive',
      mode: 'sprint',
    }),
    0,
  );
  assert.equal(
    calculateAnswerPoints({
      isCorrect: true,
      nextStreak: 1,
      difficulty: 'Board',
      mode: 'practice',
    }),
    10,
  );
  assert.equal(
    calculateAnswerPoints({
      isCorrect: true,
      nextStreak: 4,
      difficulty: 'Competitive',
      mode: 'sprint',
    }),
    15 + 6 + 2,
  );
});

test('createQuizSession, submitSessionAnswer, and advanceSessionQuestion run end-to-end cleanly', () => {
  let session = createQuizSession({
    subjectFilter: 'all',
    difficultyFilter: 'All',
    mode: 'sprint',
    seed: 42,
    nowMs: 1000,
  });
  assert.equal(session.questionIds.length, 10);
  assert.equal(session.currentIndex, 0);

  // Answer first question correctly
  const correctIdx = session.currentQuestion.correctIndex;
  const res1 = submitSessionAnswer(session, correctIdx);
  assert.equal(res1.isCorrect, true);
  assert.ok(res1.pointsEarned > 0);
  session = res1.nextState;
  assert.equal(session.streak, 1);
  assert.equal(session.correctCount, 1);

  // Double-submission on same question is idempotent
  const duplicate = submitSessionAnswer(session, (correctIdx + 1) % 4);
  assert.equal(duplicate.nextState.answeredCount, 1);

  // Advance to second question and answer wrong
  const adv = advanceSessionQuestion(session);
  assert.equal(adv.completed, false);
  session = adv.nextState;
  assert.equal(session.currentIndex, 1);
  assert.equal(session.selectedIndex, null);

  const wrongIdx = (session.currentQuestion.correctIndex + 1) % 4;
  const res2 = submitSessionAnswer(session, wrongIdx);
  assert.equal(res2.isCorrect, false);
  assert.equal(res2.pointsEarned, 0);
  session = res2.nextState;
  assert.equal(session.streak, 0);
  assert.equal(session.bestStreak, 1);
  assert.equal(session.answeredCount, 2);
  assert.equal(computeAccuracyPercent(session.correctCount, session.answeredCount), 50);

  const subjectCounts = getSubjectCountsInHistory(session.history);
  const totalFromSubjects =
    subjectCounts.physics.total + subjectCounts.chemistry.total + subjectCounts.math.total;
  assert.equal(totalFromSubjects, 2);
});

test('startingQuestionId pins requested question to index 0', () => {
  const session = createQuizSession({
    subjectFilter: 'all',
    difficultyFilter: 'All',
    mode: 'practice',
    seed: 7,
    startingQuestionId: 8450,
  });
  assert.equal(session.questionIds[0], 8450);
  assert.equal(session.currentQuestion.id, 8450);
});

test('formatTimerSeconds formats mm:ss with zero padding', () => {
  assert.equal(formatTimerSeconds(0), '00:00');
  assert.equal(formatTimerSeconds(65), '01:05');
  assert.equal(formatTimerSeconds(300), '05:00');
});
