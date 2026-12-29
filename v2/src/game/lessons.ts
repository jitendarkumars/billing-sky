// The names and order of the lessons, small enough to be loaded with the game.
export type LessonId = 'launch' | 'turns' | 'speed' | 'thermal' | 'circuit' | 'folds' | 'ridge';
export const LESSONS: { id: LessonId; steps: number }[] = [{ id: 'launch', steps: 4 }, { id: 'turns', steps: 3 }, { id: 'speed', steps: 4 }, { id: 'thermal', steps: 2 }, { id: 'circuit', steps: 4 }, { id: 'folds', steps: 3 }, { id: 'ridge', steps: 4 }];
/** a lesson opens when the one before it has been passed */
export const opened = (S: Record<string, number>, i: number) => i === 0 || !!S[LESSONS[i - 1].id] || !!S[LESSONS[i].id];
