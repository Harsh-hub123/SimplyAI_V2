// Stable screen identifiers map to the existing numbered lesson URLs.
export const instructionalTopics = [
  { id: 'mathematics', name: 'Mathematics', screens: [
    { id: 'why-mathematics', title: 'Why does AI need mathematics?' },
    { id: 'organizing-information', title: 'How do we organize information for an AI model?' },
    { id: 'relationships-and-change', title: 'Understanding relationships and change' },
    { id: 'uncertainty', title: 'A prediction is not the truth.' },
    { id: 'big-picture', title: 'The big picture.' },
  ] },
  { id: 'data-representation', name: 'Data Representation', screens: [
    { id: 'purpose', title: 'Give the information a purpose' },
    { id: 'examples', title: 'Bring examples together' },
    { id: 'meaning', title: 'Give numbers meaning' },
    { id: 'big-picture', title: 'The big picture.' },
  ] },
] as const;

export const learningLocationKey = 'simply-ai:last-instruction:v1';
type LearningLocation = { version: 1; topicId: string; screenId: string };
export function instructionalDestination(topicId: string, step: number) {
  const topic = instructionalTopics.find(topic => topic.id === topicId);
  const screen = Number.isInteger(step) && step >= 1 ? topic?.screens[step - 1] : undefined;
  if (!topic || !screen) return null;
  return { topic, screen, step, route: `/learn?topic=${topic.id}&step=${step}` };
}
export function readLearningLocation() {
  try {
    const value: LearningLocation | null = JSON.parse(localStorage.getItem(learningLocationKey) ?? 'null');
    if (value?.version !== 1) return null;
    const topic = instructionalTopics.find(topic => topic.id === value.topicId);
    const index = topic?.screens.findIndex(screen => screen.id === value.screenId) ?? -1;
    return topic && index >= 0 ? instructionalDestination(topic.id, index + 1) : null;
  } catch { return null; }
}
export function saveLearningLocation(topicId: string, step: number) {
  const destination = instructionalDestination(topicId, step);
  if (!destination) return;
  try {
    const value: LearningLocation = { version: 1, topicId, screenId: destination.screen.id };
    const serialized = JSON.stringify(value);
    if (localStorage.getItem(learningLocationKey) !== serialized) localStorage.setItem(learningLocationKey, serialized);
  } catch { /* Learning remains available when browser storage is restricted. */ }
}
