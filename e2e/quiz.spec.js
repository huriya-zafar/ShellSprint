import { test, expect } from '@playwright/test';
import { QUESTIONS } from '../src/data/quizQuestions.js';

test('answer, submit, review, retry incorrect and retake', async ({ page }) => {
  await page.goto('/quiz');
  await page.getByRole('button', { name: 'Beginner' }).click();
  const questions = QUESTIONS.filter((q) => q.level === 'Beginner');
  const submit = page.getByRole('button', { name: 'Submit quiz' });
  await expect(submit).toBeDisabled();
  for (const [i, q] of questions.entries()) {
    await page.getByRole('radio').nth(i === 0 ? (q.answer + 1) % 4 : q.answer).check();
    if (i < questions.length - 1) await page.getByRole('button', { name: 'Next' }).click();
  }
  await submit.click();
  await page.getByRole('button', { name: 'Yes, submit' }).click();
  await expect(page.getByRole('heading', { name: 'Score: 9 out of 10 (90%)' })).toBeVisible();
  await page.getByRole('button', { name: 'Retry incorrect questions' }).click();
  await expect(page.getByText('Question 1 of 1.')).toBeVisible();
  await page.getByRole('radio').nth(questions[0].answer).check();
  await submit.click();
  await page.getByRole('button', { name: 'Yes, submit' }).click();
  await expect(page.getByRole('heading', { name: 'Score: 1 out of 1 (100%)' })).toBeVisible();
  await page.getByRole('button', { name: 'Retake quiz' }).click();
  await expect(page.getByText('Question 1 of 10.')).toBeVisible();
});
