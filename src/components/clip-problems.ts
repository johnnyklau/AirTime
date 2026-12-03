import type { ClipProblem } from '@/core';

/** What to tell the user when `parseClip` refuses the times they marked. */
export const clipProblems: Record<ClipProblem, string> = {
  'start-not-before-end':
    'The end must come after the start. Move past the start, then mark the end.',
  'outside-video': 'The Clip must be inside the video.',
};
