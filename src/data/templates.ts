export interface JournalTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  defaultTitle: (dateStr: string) => string;
  tags: string[];
  contentHtml: string;
}

export const JOURNAL_TEMPLATES: JournalTemplate[] = [
  {
    id: 'daily-journal',
    name: 'Daily Journal',
    category: 'Daily',
    description: 'Anchor the day with intention, observation, and evening closure.',
    defaultTitle: (d) => `Daily Chronicle — ${d}`,
    tags: ['daily', 'chronicle'],
    contentHtml: `<h2>Morning Intention</h2><p>What deserves my undivided attention today?</p><ul><li><p>Primary focus: </p></li><li><p>Quiet boundary to protect: </p></li></ul><h2>Observations &amp; Moments</h2><p>Note anything worth remembering as the day unfolds.</p><h2>Evening Resonance</h2><p>What shifted in my thinking by nightfall?</p>`,
  },
  {
    id: 'morning-pages',
    name: 'Morning Pages',
    category: 'Practice',
    description: 'Unfiltered stream-of-consciousness writing at the start of the day.',
    defaultTitle: (d) => `Morning Pages — ${d}`,
    tags: ['morning-pages', 'stream'],
    contentHtml: `<p><em>Begin without editing. Let the mind clear its desk onto the page...</em></p><p></p>`,
  },
  {
    id: 'evening-reflection',
    name: 'Evening Reflection',
    category: 'Reflection',
    description: 'Review the texture of the day with honesty and calm.',
    defaultTitle: (d) => `Evening Reflection — ${d}`,
    tags: ['evening', 'reflection'],
    contentHtml: `<h2>What felt true today</h2><p></p><h2>Where friction appeared</h2><p></p><h2>One thing to carry into tomorrow</h2><blockquote><p></p></blockquote>`,
  },
  {
    id: 'gratitude-journal',
    name: 'Gratitude Journal',
    category: 'Mindfulness',
    description: 'Record three specific details or people that enriched the day.',
    defaultTitle: (d) => `Gratitude Ledger — ${d}`,
    tags: ['gratitude'],
    contentHtml: `<h2>Three Quiet Gifts</h2><ol><li><p>A small sensory detail I noticed: </p></li><li><p>Someone whose presence or work helped me: </p></li><li><p>Something in my own craft or body I am thankful for: </p></li></ol>`,
  },
  {
    id: 'travel-journal',
    name: 'Travel Journal',
    category: 'Field Notes',
    description: 'Capture places, sensory atmosphere, conversations, and coordinates.',
    defaultTitle: (d) => `Field Dispatch — ${d}`,
    tags: ['travel', 'field-notes'],
    contentHtml: `<h2>Place &amp; Atmosphere</h2><p><strong>Location:</strong> <br><strong>Weather &amp; Light:</strong> </p><h2>Scenes &amp; Encounters</h2><p></p><h2>Details Worth Keeping</h2><ul><li><p>Architecture / landscape: </p></li><li><p>Sound or scent: </p></li><li><p>A line overheard or remembered: </p></li></ul>`,
  },
  {
    id: 'reading-journal',
    name: 'Reading Journal',
    category: 'Literature',
    description: 'Distill passages, arguments, and personal responses to a book or essay.',
    defaultTitle: () => 'Reading Notes: ',
    tags: ['reading', 'literature'],
    contentHtml: `<h2>Work &amp; Author</h2><p><strong>Title:</strong> <br><strong>Author:</strong> </p><h2>Key Passages</h2><blockquote><p>Paste or transcribe a passage that stopped you...</p></blockquote><h2>Marginalia &amp; Response</h2><p>How does this connect to questions I am already carrying?</p>`,
  },
  {
    id: 'idea-journal',
    name: 'Idea Journal',
    category: 'Synthesis',
    description: 'Incubate nascent concepts, hypotheses, and creative directions.',
    defaultTitle: () => 'Seed Idea: ',
    tags: ['idea', 'synthesis'],
    contentHtml: `<h2>The Core Spark</h2><p></p><h2>Why It Matters</h2><p></p><h2>Open Questions &amp; Next Experiments</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p>Test assumption: </p></li><li data-type="taskItem" data-checked="false"><p>Gather references in Library</p></li></ul>`,
  },
  {
    id: 'project-journal',
    name: 'Project Journal',
    category: 'Craft',
    description: 'Log architectural decisions, breakthroughs, and blockers on a build.',
    defaultTitle: (d) => `Studio Log — ${d}`,
    tags: ['project', 'studio-log'],
    contentHtml: `<h2>Current Milestone</h2><p></p><h2>Decisions Made &amp; Rationale</h2><p></p><h2>Next Concrete Steps</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p></p></li></ul>`,
  },
  {
    id: 'meeting-notes',
    name: 'Meeting Notes',
    category: 'Dialogue',
    description: 'Structured record of participants, insights, and follow-up commitments.',
    defaultTitle: (d) => `Dialogue Notes — ${d}`,
    tags: ['meeting', 'dialogue'],
    contentHtml: `<h2>Context &amp; Participants</h2><p></p><h2>Key Takeaways</h2><ul><li><p></p></li></ul><h2>Commitments</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p></p></li></ul>`,
  },
  {
    id: 'personal-reflections',
    name: 'Personal Reflections',
    category: 'Depth',
    description: 'Long-form inquiry into values, transitions, and inner life.',
    defaultTitle: () => 'Personal Inquiry: ',
    tags: ['reflection', 'inquiry'],
    contentHtml: `<h2>The Question I Am Holding</h2><blockquote><p></p></blockquote><h2>Examining Both Sides</h2><p></p><h2>Where I Stand Right Now</h2><p></p>`,
  },
  {
    id: 'free-writing',
    name: 'Free Writing',
    category: 'Open',
    description: 'A clean archival sheet with no prompts or structure.',
    defaultTitle: () => 'Untitled Entry',
    tags: [],
    contentHtml: `<p></p>`,
  },
];
