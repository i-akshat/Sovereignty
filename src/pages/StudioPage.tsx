import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Flag,
  Kanban,
  List as ListIcon,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import {
  createValidatedGoal,
  createValidatedProject,
  createValidatedTask,
  db,
  patchRecord,
  todayIsoDate,
} from '../db/database';
import type {
  PriorityLevel,
  Project,
  ProjectStatus,
  StudioTask,
  TaskStatus,
} from '../types/sovereignty';
import { useUniverse } from '../context/UniverseContext';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Modal,
} from '../components/ui/Primitives';
import { ConnectedKnowledgePanel } from '../components/knowledge/LinkManagerModal';

type StudioView = 'list' | 'board' | 'timeline' | 'calendar' | 'goals';

export const StudioPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { notify } = useUniverse();

  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const goals = useLiveQuery(() => db.goals.toArray(), []) ?? [];

  const selectedProjectId = searchParams.get('project');
  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId],
  );

  const [viewMode, setViewMode] = useState<StudioView>('list');
  const [showArchivedProjects, setShowArchivedProjects] = useState(false);

  // Modals
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [pTitle, setPTitle] = useState('');
  const [pGoal, setPGoal] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pPriority, setPPriority] = useState<PriorityLevel>('medium');
  const [pDeadline, setPDeadline] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [taskPriority, setTaskPriority] = useState<PriorityLevel>('medium');
  const [taskMilestone, setTaskMilestone] = useState(false);
  const [taskProjectId, setTaskProjectId] = useState('');

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [gTitle, setGTitle] = useState('');
  const [gHorizon, setGHorizon] = useState<'quarter' | 'year' | 'longterm'>('quarter');
  const [gDesc, setGDesc] = useState('');

  const [deleteProjectTarget, setDeleteProjectTarget] = useState<Project | null>(null);

  useEffect(() => {
    if (selectedProjectId) setTaskProjectId(selectedProjectId);
  }, [selectedProjectId]);

  const visibleProjects = useMemo(
    () =>
      projects.filter((p) => (showArchivedProjects ? true : p.status !== 'archived')),
    [projects, showArchivedProjects],
  );

  const scopedTasks = useMemo(
    () =>
      selectedProject
        ? tasks.filter((t) => t.projectId === selectedProject.id)
        : tasks,
    [tasks, selectedProject],
  );

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim()) return;
    const created = await createValidatedProject({
      title: pTitle.trim(),
      goal: pGoal.trim(),
      description: pDesc.trim(),
      priority: pPriority,
      deadline: pDeadline || null,
      status: 'active',
    });
    setPTitle('');
    setPGoal('');
    setPDesc('');
    setPDeadline('');
    setProjectModalOpen(false);
    setSearchParams({ project: created.id });
    notify({ tone: 'success', title: `Project "${created.title}" created` });
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await createValidatedTask({
      title: taskTitle.trim(),
      projectId: taskProjectId || null,
      dueDate: taskDue || null,
      priority: taskPriority,
      isMilestone: taskMilestone,
    });
    setTaskTitle('');
    setTaskDue('');
    setTaskMilestone(false);
    notify({ tone: 'success', title: 'Task added' });
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim()) return;
    await createValidatedGoal({
      title: gTitle.trim(),
      horizon: gHorizon,
      description: gDesc.trim(),
    });
    setGTitle('');
    setGDesc('');
    setGoalModalOpen(false);
    notify({ tone: 'success', title: 'Goal recorded' });
  };

  const cycleTaskStatus = async (task: StudioTask, nextStatus?: TaskStatus) => {
    const target: TaskStatus =
      nextStatus ??
      (task.status === 'todo'
        ? 'in_progress'
        : task.status === 'in_progress'
          ? 'done'
          : 'todo');
    await patchRecord(db.tasks, task.id, {
      status: target,
      completedAt: target === 'done' ? new Date().toISOString() : null,
      updatedAt: new Date().toISOString(),
    });
  };

  const tasksWithDates = useMemo(
    () =>
      scopedTasks
        .filter((t) => Boolean(t.dueDate))
        .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '')),
    [scopedTasks],
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <div className="text-xs uppercase tracking-[0.16em] text-[var(--accent-strong)]">
            World V · Studio
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium mt-1">
            Work that grows beside you.
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Keep the things you mean to make close, without turning them into a race.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setGoalModalOpen(true)}>
            <Target className="w-3.5 h-3.5 text-[var(--accent)]" />
            New Goal
          </Button>
          <Button variant="primary" size="sm" onClick={() => setProjectModalOpen(true)}>
            <Plus className="w-4 h-4" />
            New Project
          </Button>
        </div>
      </div>

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['list', 'List', <ListIcon key="l" className="w-3.5 h-3.5" />],
              ['board', 'Board', <Kanban key="b" className="w-3.5 h-3.5" />],
              ['timeline', 'Timeline', <Clock key="t" className="w-3.5 h-3.5" />],
              ['calendar', 'Deadlines', <Calendar key="c" className="w-3.5 h-3.5" />],
              ['goals', 'Goals', <Target key="g" className="w-3.5 h-3.5" />],
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewMode(id)}
              className={`px-3 py-1.5 rounded-[var(--radius-sm)] text-xs flex items-center gap-1.5 cursor-pointer border ${
                viewMode === id
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-strong)] font-medium'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
          <input
            type="checkbox"
            checked={showArchivedProjects}
            onChange={(e) => setShowArchivedProjects(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          Show archived projects
        </label>
      </div>

      {/* Main Split: Projects Sidebar + Active Workspace */}
      {viewMode === 'goals' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.length === 0 ? (
              <EmptyState
                icon={<Target className="w-5 h-5" />}
                title="Set your personal horizons"
                description="Track quarterly, annual, and long-term ambitions without artificial pressure."
                action={
                  <Button variant="primary" onClick={() => setGoalModalOpen(true)}>
                    Create Goal
                  </Button>
                }
              />
            ) : (
              goals.map((g) => (
                <Card key={g.id} className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge tone={g.completed ? 'success' : 'accent'}>{g.horizon}</Badge>
                      <h3 className="font-editorial text-xl font-medium mt-1.5">{g.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        patchRecord(db.goals, g.id, {
                          completed: !g.completed,
                          progress: !g.completed ? 100 : g.progress,
                          completedAt: !g.completed ? new Date().toISOString() : null,
                        })
                      }
                      className="text-xs px-2.5 py-1 rounded border border-[var(--border-medium)] cursor-pointer"
                    >
                      {g.completed ? 'Completed' : 'Mark Done'}
                    </button>
                  </div>
                  {g.description && (
                    <p className="text-xs text-[var(--text-secondary)]">{g.description}</p>
                  )}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                      <span>Progress</span>
                      <span>{g.progress}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={g.progress}
                      aria-label={`Progress for ${g.title}`}
                      onChange={(e) =>
                        patchRecord(db.goals, g.id, {
                          progress: Number(e.target.value),
                          completed: Number(e.target.value) === 100,
                        })
                      }
                      className="w-full accent-[var(--accent)]"
                    />
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Projects Column */}
          <aside className="lg:col-span-4 space-y-2.5">
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className={`w-full text-left px-3.5 py-2.5 rounded-[var(--radius-sm)] text-xs font-medium border cursor-pointer ${
                !selectedProject
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-strong)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              All Projects &amp; Inbox ({tasks.length} tasks)
            </button>

            {visibleProjects.map((p) => {
              const pTasks = tasks.filter((t) => t.projectId === p.id);
              const done = pTasks.filter((t) => t.status === 'done').length;
              const isSelected = selectedProject?.id === p.id;
              return (
                <Card
                  key={p.id}
                  onClick={() => setSearchParams({ project: p.id })}
                  className={`p-4 ${
                    isSelected ? 'border-[var(--accent)] bg-[var(--accent-soft)]/25' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm truncate">{p.title}</span>
                    <Badge tone={p.status === 'completed' ? 'success' : 'accent'}>
                      {p.status}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-1.5 flex justify-between">
                    <span>
                      {done}/{pTasks.length} completed
                    </span>
                    {p.deadline && <span>Due {p.deadline}</span>}
                  </div>
                </Card>
              );
            })}
          </aside>

          {/* Tasks & Project Workspace */}
          <section className="lg:col-span-8 space-y-5">
            {selectedProject && (
              <Card className="p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-editorial text-2xl font-medium">{selectedProject.title}</h2>
                    {selectedProject.goal && (
                      <p className="text-xs text-[var(--accent-strong)] mt-1">
                        Goal: {selectedProject.goal}
                      </p>
                    )}
                    {selectedProject.description && (
                      <p className="text-sm text-[var(--text-secondary)] mt-2">
                        {selectedProject.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Project status"
                      value={selectedProject.status}
                      onChange={(e) =>
                        patchRecord(db.projects, selectedProject.id, {
                          status: e.target.value as ProjectStatus,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className="text-xs px-2.5 py-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-medium)]"
                    >
                      <option value="envisioning">Envisioning</option>
                      <option value="active">Active</option>
                      <option value="paused">Paused</option>
                      <option value="completed">Completed</option>
                      <option value="archived">Archived</option>
                    </select>
                    <button
                      type="button"
                      aria-label="Delete project"
                      onClick={() => setDeleteProjectTarget(selectedProject)}
                      className="p-2 text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Project Notes
                  </label>
                  <textarea
                    rows={3}
                    value={selectedProject.notesHtml}
                    onChange={(e) =>
                      patchRecord(db.projects, selectedProject.id, {
                        notesHtml: e.target.value,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    placeholder="Keep project notes, decisions, and references..."
                    className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                  />
                </div>

                <ConnectedKnowledgePanel
                  itemId={selectedProject.id}
                  itemType="project"
                  itemTitle={selectedProject.title}
                />
              </Card>
            )}

            {/* Add Task Bar */}
            <form
              onSubmit={handleCreateTask}
              className="p-3.5 rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Add a concrete task or milestone..."
                aria-label="New task title"
                className="flex-1 min-w-[180px] text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
              />
              <input
                type="date"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                aria-label="Task due date"
                className="text-xs px-2.5 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
              />
              <select
                aria-label="Task priority"
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as PriorityLevel)}
                className="text-xs px-2.5 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] px-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={taskMilestone}
                  onChange={(e) => setTaskMilestone(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                Milestone
              </label>
              <Button type="submit" variant="primary" size="sm" disabled={!taskTitle.trim()}>
                Add Task
              </Button>
            </form>

            {/* VIEW: List */}
            {viewMode === 'list' && (
              <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                {scopedTasks.length === 0 ? (
                  <p className="p-6 text-sm text-[var(--text-muted)] text-center">
                    No tasks yet. Add one above to begin.
                  </p>
                ) : (
                  scopedTasks.map((t) => (
                    <div
                      key={t.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => cycleTaskStatus(t)}
                        className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        {t.status === 'done' ? (
                          <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div
                            className={`text-sm truncate ${
                              t.status === 'done'
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {t.title}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-2">
                            <span>{t.priority}</span>
                            {t.dueDate && <span>· Due {t.dueDate}</span>}
                            {t.isMilestone && (
                              <span className="text-[var(--accent-strong)] inline-flex items-center gap-0.5">
                                · <Flag className="w-3 h-3" /> Milestone
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge tone={t.status === 'done' ? 'success' : 'neutral'}>
                          {t.status.replace('_', ' ')}
                        </Badge>
                        <button
                          type="button"
                          aria-label={`Delete task ${t.title}`}
                          onClick={() => db.tasks.delete(t.id)}
                          className="p-1 text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* VIEW: Board */}
            {viewMode === 'board' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(
                  [
                    ['todo', 'To Do'],
                    ['in_progress', 'In Progress'],
                    ['done', 'Completed'],
                  ] as const
                ).map(([colStatus, colLabel]) => {
                  const colTasks = scopedTasks.filter((t) => t.status === colStatus);
                  return (
                    <div
                      key={colStatus}
                      className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                          {colLabel}
                        </span>
                        <Badge>{colTasks.length}</Badge>
                      </div>
                      {colTasks.map((t) => (
                        <div
                          key={t.id}
                          className="p-3 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2"
                        >
                          <div className="text-sm font-medium">{t.title}</div>
                          <div className="flex items-center justify-between gap-1 text-[10px] text-[var(--text-muted)]">
                            <span>{t.dueDate ?? t.priority}</span>
                            <div className="flex gap-1">
                              {colStatus !== 'todo' && (
                                <button
                                  type="button"
                                  onClick={() => cycleTaskStatus(t, 'todo')}
                                  className="px-1.5 py-0.5 rounded bg-[var(--bg-interactive)] cursor-pointer"
                                >
                                  To Do
                                </button>
                              )}
                              {colStatus !== 'in_progress' && (
                                <button
                                  type="button"
                                  onClick={() => cycleTaskStatus(t, 'in_progress')}
                                  className="px-1.5 py-0.5 rounded bg-[var(--bg-interactive)] cursor-pointer"
                                >
                                  Active
                                </button>
                              )}
                              {colStatus !== 'done' && (
                                <button
                                  type="button"
                                  onClick={() => cycleTaskStatus(t, 'done')}
                                  className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-strong)] cursor-pointer"
                                >
                                  Done
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}

            {/* VIEW: Timeline / Deadlines */}
            {(viewMode === 'timeline' || viewMode === 'calendar') && (
              <div className="space-y-3">
                {tasksWithDates.length === 0 ? (
                  <Card className="p-6 text-sm text-[var(--text-muted)] text-center">
                    Assign due dates to tasks to view them chronologically here.
                  </Card>
                ) : (
                  tasksWithDates.map((t) => (
                    <Card key={t.id} className="p-4 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs text-[var(--accent-strong)] font-mono-tech">
                          {t.dueDate}
                        </div>
                        <div className="text-sm font-medium mt-0.5">{t.title}</div>
                      </div>
                      <Badge tone={t.status === 'done' ? 'success' : 'neutral'}>
                        {t.status.replace('_', ' ')}
                      </Badge>
                    </Card>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* New Project Modal */}
      <Modal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        title="New Studio Project"
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label htmlFor="project-title-input" className="block text-xs text-[var(--text-secondary)] mb-1">
              Project Title
            </label>
            <input
              id="project-title-input"
              type="text"
              required
              value={pTitle}
              onChange={(e) => setPTitle(e.target.value)}
              placeholder="e.g., Monograph Draft, Garden Architecture..."
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Core Goal</label>
            <input
              type="text"
              value={pGoal}
              onChange={(e) => setPGoal(e.target.value)}
              placeholder="What does completion look like?"
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Priority</label>
              <select
                value={pPriority}
                onChange={(e) => setPPriority(e.target.value as PriorityLevel)}
                className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Target Deadline
              </label>
              <input
                type="date"
                value={pDeadline}
                min={todayIsoDate()}
                onChange={(e) => setPDeadline(e.target.value)}
                className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
            <textarea
              rows={2}
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setProjectModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create Project
            </Button>
          </div>
        </form>
      </Modal>

      {/* New Goal Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="Define Personal Goal"
      >
        <form onSubmit={handleCreateGoal} className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Goal</label>
            <input
              type="text"
              required
              value={gTitle}
              onChange={(e) => setGTitle(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Horizon</label>
            <select
              value={gHorizon}
              onChange={(e) => setGHorizon(e.target.value as 'quarter' | 'year' | 'longterm')}
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
            >
              <option value="quarter">This Quarter</option>
              <option value="year">This Year</option>
              <option value="longterm">Long-Term</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Reflection</label>
            <textarea
              rows={2}
              value={gDesc}
              onChange={(e) => setGDesc(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setGoalModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Goal
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteProjectTarget}
        onClose={() => setDeleteProjectTarget(null)}
        onConfirm={async () => {
          if (!deleteProjectTarget) return;
          const tIds = tasks.filter((t) => t.projectId === deleteProjectTarget.id).map((t) => t.id);
          await db.transaction('rw', [db.projects, db.tasks], async () => {
            await db.tasks.bulkDelete(tIds);
            await db.projects.delete(deleteProjectTarget.id);
          });
          setSearchParams({});
          notify({ tone: 'info', title: 'Project deleted' });
        }}
        title="Delete Project?"
        message={`Deleting "${deleteProjectTarget?.title}" will remove the project and its ${
          tasks.filter((t) => t.projectId === deleteProjectTarget?.id).length
        } tasks.`}
        confirmLabel="Delete Project"
      />
    </div>
  );
};
