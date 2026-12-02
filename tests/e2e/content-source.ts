/**
 * Which build a test is running against, from the Playwright project's
 * metadata (see playwright.config.ts).
 */
import type { TestInfo } from '@playwright/test';

export function isFixtureBuild(testInfo: TestInfo): boolean {
  const content: unknown = testInfo.project.metadata.content;
  return content === 'fixtures';
}
