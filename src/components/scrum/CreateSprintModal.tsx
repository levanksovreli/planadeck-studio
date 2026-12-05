import React, { useEffect, useState } from 'react';
import { Modal } from '../Modal';

interface CreateSprintModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (values: {
    name: string;
    goal: string;
    startDate: string;
    endDate: string;
  }) => void;
}

export function CreateSprintModal({
  open,
  onClose,
  onCreate,
}: CreateSprintModalProps) {
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName('');
    setGoal('');
    setStartDate('');
    setEndDate('');
    setError('');
  }, [open]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a sprint name.');
      return;
    }
    if (startDate && endDate && endDate < startDate) {
      setError('End date cannot be earlier than start date.');
      return;
    }
    onCreate({
      name: trimmed,
      goal: goal.trim(),
      startDate,
      endDate,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Sprint"
      description="Plan a focused cycle, then add backlog items and start when ready."
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="sprint-name-input"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Sprint Name
          </label>
          <input
            id="sprint-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g., Sprint 1"
            autoFocus
            className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-slate-400/20 ${
              error
                ? 'border-rose-400 focus:border-rose-500'
                : 'border-slate-200 focus:border-slate-900 dark:border-slate-700 dark:focus:border-slate-400'
            }`}
          />
          {error && (
            <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="sprint-goal-input"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Sprint Goal (optional)
          </label>
          <textarea
            id="sprint-goal-input"
            rows={2}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="What is the primary outcome for this sprint?"
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="sprint-start-date"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Start Date
            </label>
            <input
              id="sprint-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400"
            />
          </div>
          <div>
            <label
              htmlFor="sprint-end-date"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              End Date
            </label>
            <input
              id="sprint-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            Create Sprint
          </button>
        </div>
      </form>
    </Modal>
  );
}
