import { useState, useRef } from 'react';
import { toast } from 'react-hot-toast';
import {
  Repeat,
  CheckSquare,
  Plus,
  X,
  Lightbulb,
  Check,
} from 'lucide-react';

const MAX_LENGTH = 60;

const FREQ_CONFIG = {
  daily: {
    formTitle: 'Build a Habit',
    nameLabel: 'Habit Name',
    placeholder: 'What habit do you want to build?',
    hint: 'Be specific: "Read 10 pages" instead of "Read"',
    submitLabel: 'Create Habit',
    description: 'Repeat every day',
  },
  todo: {
    formTitle: 'Add a Task',
    nameLabel: 'Task Name',
    placeholder: 'What do you need to get done?',
    hint: 'Be clear: "Email John about the report" instead of "Email"',
    submitLabel: 'Create Task',
    description: 'One-time task',
  },
};

const FREQ_OPTIONS = [
  {
    type: 'daily',
    label: 'Daily Habit',
    sub: 'Repeats every day',
    icon: <Repeat size={16} />,
  },
  {
    type: 'todo',
    label: 'One-time Task',
    sub: 'Single task',
    icon: <CheckSquare size={16} />,
  },
];

const COLOR_PRESETS = ['#10b981', '#3b82f6', '#8b5cf6', '#f97316', '#ef4444', '#ec4899'];

const HabitForm = ({ onHabitCreated }) => {
  const [title, setTitle] = useState('');
  const [type, setType] = useState('daily');
  const [category, setCategory] = useState('');
  const [color, setColor] = useState('#10b981');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const inputRef = useRef(null);

  const config = FREQ_CONFIG[type];
  const isValid = title.trim().length > 0;
  const remainingChars = MAX_LENGTH - title.length;

  const charClass =
    remainingChars <= 5
      ? 'text-red-500'
      : remainingChars <= 15
      ? 'text-amber-500'
      : 'text-[#002a20]/40 dark:text-gray-500';

  const handleTypeChange = (newType) => {
    setType(newType);
    setError('');
  };

  const handleTitleChange = (e) => {
    setTitle(e.target.value);
    if (e.target.value.trim()) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isValid) {
      setError(`Please enter a ${type === 'daily' ? 'habit' : 'task'} name`);
      inputRef.current?.focus();
      return;
    }

    const token = localStorage.getItem('token');

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/v1/habits`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: title.trim(),
            type,
            description: config.description,
            category: category.trim() || 'General',
            color
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        toast.success(
          type === 'daily'
            ? 'New habit unlocked! 🚀'
            : 'Task added! Let\'s get it done ✅'
        );
        setTitle('');
        setType('daily');
        onHabitCreated(data.data);
      } else {
        toast.error(data?.message || `Could not create ${type === 'daily' ? 'habit' : 'task'}`);
      }
    } catch (err) {
      console.error(err);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 w-full text-[#002a20] dark:text-white"
    >
      {/* Frequency — moved to top so copy below reacts to it */}
      

      {/* Name field — copy driven by selected type */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="habit-title"
            className="text-xs font-bold uppercase tracking-wider text-[#002a20]/60 dark:text-gray-400 transition-all"
          >
            {config.nameLabel}
          </label>

          <span className={`text-xs font-mono transition-colors ${charClass}`}>
            {remainingChars} left
          </span>
        </div>

        <div className="relative">
          <input
            ref={inputRef}
            id="habit-title"
            type="text"
            value={title}
            maxLength={MAX_LENGTH}
            onChange={handleTitleChange}
            placeholder={config.placeholder}
            aria-describedby="entry-hint entry-error"
            className={`w-full rounded-xl border bg-white dark:bg-white/5 px-5 py-3.5 pr-11 text-base text-[#002a20] dark:text-white placeholder-[#002a20]/40 dark:placeholder-gray-600 transition-all focus:outline-none ${
              error
                ? 'border-red-500 focus:ring-2 focus:ring-red-500/20'
                : 'border-[#002a20]/20 dark:border-white/20 focus:border-[#002a20] dark:focus:border-white focus:ring-2 focus:ring-[#002a20]/15 dark:focus:ring-white/15'
            }`}
          />

          {title && (
            <button
              type="button"
              aria-label="Clear input"
              onClick={() => {
                setTitle('');
                setError('');
                inputRef.current?.focus();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#002a20]/40 dark:text-gray-500 hover:text-[#002a20] dark:hover:text-white transition-colors"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {error ? (
          <p
            id="entry-error"
            role="alert"
            className="flex items-center gap-1.5 text-xs text-red-500"
          >
            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
              !
            </span>
            {error}
          </p>
        ) : (
          <p
            id="entry-hint"
            className="flex items-center gap-1.5 text-xs text-[#002a20]/50 dark:text-gray-500"
          >
            <Lightbulb size={12} />
            {config.hint}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-wider text-[#002a20]/60 dark:text-gray-400">
          Type
        </label>

        <div
          role="radiogroup"
          aria-label="Entry type"
          className="grid grid-cols-2 gap-3 mt-1"
        >
          {FREQ_OPTIONS.map((opt) => {
            const active = type === opt.type;

            return (
              <button
                key={opt.type}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => handleTypeChange(opt.type)}
                className={`relative flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all duration-200 ${
                  active
                    ? 'bg-[#002a20] dark:bg-white border-[#002a20] dark:border-white ring-2 ring-[#002a20]/20 dark:ring-white/20 shadow-lg shadow-[#002a20]/15'
                    : 'bg-white dark:bg-white/5 border-[#002a20]/10 dark:border-white/10 hover:border-[#002a20]/30 dark:hover:border-white/20 hover:bg-[#002a20]/5 dark:hover:bg-white/10 cursor-pointer'
                }`}
              >
                {active && (
                  <div className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500">
                    <Check size={12} className="text-white" />
                  </div>
                )}

                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                    active
                      ? 'bg-white/15 text-white dark:bg-black/15 dark:text-black'
                      : 'bg-[#002a20]/8 text-[#002a20]/60 dark:bg-white/10 dark:text-gray-400'
                  }`}
                >
                  {opt.icon}
                </div>

                <div>
                  <p
                    className={`text-sm font-semibold ${
                      active ? 'text-white dark:text-black' : 'text-[#002a20] dark:text-white'
                    }`}
                  >
                    {opt.label}
                  </p>
                  <p
                    className={`mt-1 text-xs ${
                      active ? 'text-white/60 dark:text-black/60' : 'text-[#002a20]/45 dark:text-gray-500'
                    }`}
                  >
                    {opt.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Category & Color Accents */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Category Input */}
        <div className="space-y-2">
          <label htmlFor="habit-category" className="text-xs font-bold uppercase tracking-wider text-[#002a20]/60 dark:text-gray-400">
            Category
          </label>
          <input
            id="habit-category"
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="e.g. Fitness, Work, Mind"
            className="w-full rounded-xl border border-[#002a20]/20 dark:border-white/20 bg-white dark:bg-white/5 px-4 py-3 text-sm text-[#002a20] dark:text-white placeholder-[#002a20]/40 dark:placeholder-gray-600 focus:outline-none focus:border-[#002a20] dark:focus:border-white focus:ring-2 focus:ring-[#002a20]/10 dark:focus:ring-white/10 transition-all font-medium"
          />
        </div>

        {/* Color Palette Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-[#002a20]/60 dark:text-gray-400">
            Color Accent
          </label>
          <div className="flex items-center gap-3 h-11">
            {COLOR_PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={`w-6 h-6 rounded-full cursor-pointer transition-all relative ${
                  color === c 
                    ? 'scale-125 ring-2 ring-offset-2 ring-[#002a20] dark:ring-offset-black dark:ring-white shadow-sm' 
                    : 'hover:scale-110'
                }`}
                title={c}
              >
                {color === c && <Check size={11} className="text-white absolute inset-0 m-auto font-bold" />}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full rounded-xl bg-[#002a20] dark:bg-white text-white dark:text-black font-bold py-3.5 flex items-center justify-center gap-2 text-base transition-all duration-200 hover:bg-[#003d2e] dark:hover:bg-gray-100 active:scale-[0.99] shadow-lg shadow-[#002a20]/20 dark:shadow-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        {isLoading ? (
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 dark:border-black/30 border-t-white dark:border-t-black" />
        ) : (
          <>
            <Plus size={20} />
            {config.submitLabel}
          </>
        )}
      </button>
    </form>
  );
};

export default HabitForm;