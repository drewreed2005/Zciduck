
import { useEffect, useState } from "react";
import TaskList from "./TaskList.jsx";
import "./focus.css";

const STORAGE_KEY = "mm-focus-tasks";
const SETTINGS_KEY = "mm-focus-settings";

const DEFAULT_SETTINGS = {
    sound: true,
    checkInEnabled: false,
    checkInIntervalMinutes: 25,
    checkInSound: true,
};

const AFFIRMATIONS = [
    "Every time you complete a task, you will be nagged less.",
    "Working is the only thing we were put on the earth to do.",
    "The entire world is at stake if you don't get going right now.",
    "I'll hurt you or something if you don't get to work right now.",
    "Think of your kids. By Jove.",
    "You're probably supposed to be working right now. If you're not, you can still work on something.",
    "Can't you do anything right?",
    "*cracks knuckles*",
    "Would you rather be playing dishes? Too bad.",
    "Would you rather be playing laundry? Too bad.",
    "I was almost called \"NagBot\" but they didn't like what happened when I became corporeal",
    "Be thankful Santa doesn't like Take On Me either or I swear he would've added it as punishment.",
    "Remember to breathe. You have to do that to work successfully.",
    "Go smoke a cigarette if you have to.",
    "You think I like nagging you? This is work for me, too. We're both working right now."
];

const CHECK_IN_MESSAGES = [
    "Are you still focused?",
    "Are you still working?",
    "Work work work work work work work",
    "Hey. Stop being distracted. If you are distracted.",
    "NAG BUDDY HERE. NAG BUDDY HERE. LOOK LOOK LOOK.",
    "Are you still making progress?",
    "I'm going to freak out if you're not still focused right now.",
    "Tell me you're still focused and then go right back to being focused."
];

// Offering playful responses when confirming continued focus.
const CHECK_IN_RESPONSES = [
    "Yes, I'm focused.",
    "Yes. I'm sorry Nag Buddy.",
    "Yep.",
    "Mhm.",
    "I'm focused, Nag Buddy.",
    "Thanks, Nag Buddy. I am focused still.",
    "Aye aye.",
    "I will continue to work now.",
];

// Loading persisted data while handling unavailable or invalid storage.
function loadStorage(key, fallback) {
    try {
        const stored = localStorage.getItem(key);
        return stored ? JSON.parse(stored) : fallback;
    } catch {
        return fallback;
    }
}

// Generating optional sound effects without external audio assets.
function playSound(frequency = 660) {
    try {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        const context = new AudioContextClass();
        const oscillator = context.createOscillator();
        const gain = context.createGain();

        oscillator.frequency.value = frequency;
        oscillator.type = "sine";

        gain.gain.setValueAtTime(0.12, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            context.currentTime + 0.25
        );

        oscillator.connect(gain);
        gain.connect(context.destination);

        oscillator.start();
        oscillator.stop(context.currentTime + 0.25);
        oscillator.onended = () => context.close();
    } catch {
        // Continuing silently when browser audio is unavailable.
    }
}

function formatElapsed(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;

    return [hours, minutes, remainder]
        .map((value) => String(value).padStart(2, "0"))
        .join(":");
}

export default function FocusPage() {
    const [tasks, setTasks] = useState(() =>
        loadStorage(STORAGE_KEY, [])
    );

    const [settings, setSettings] = useState(() => ({
        ...DEFAULT_SETTINGS,
        ...loadStorage(SETTINGS_KEY, {}),
    }));

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [now, setNow] = useState(Date.now());
    const [affirmation, setAffirmation] = useState(AFFIRMATIONS[0]);

    const [checkInOpen, setCheckInOpen] = useState(false);
    const [nextCheckInAt, setNextCheckInAt] = useState(null);
    const [checkInMessage, setCheckInMessage] = useState(
        CHECK_IN_MESSAGES[0]
    );
    const [checkInResponse, setCheckInResponse] = useState(
        CHECK_IN_RESPONSES[0]
    );

    // Tracking the active task and its current session.
    const activeTask = tasks.find((task) =>
        !task.completedAt &&
        task.sessions.some((session) => session.end === null)
    );

    const activeTaskId = activeTask?.id ?? null;
    const activeSession = activeTask?.sessions.find(
        (session) => session.end === null
    );
    const activeSessionStart = activeSession?.start ?? null;

    // Persisting task data whenever it changes.
    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }, [tasks]);

    // Persisting user settings independently of task data.
    useEffect(() => {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }, [settings]);

    // Refreshing displayed timers without changing session timestamps.
    useEffect(() => {
        const interval = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(interval);
    }, []);

    // Scheduling one check-in at a time during an active focus session.
    useEffect(() => {
        if (
            !activeTask ||
            !settings.checkInEnabled ||
            checkInOpen
        ) {
            if (!activeTask || !settings.checkInEnabled) {
                setCheckInOpen(false);
                setNextCheckInAt(null);
            }

            return;
        }

        // Starting the first countdown when a session becomes eligible.
        if (nextCheckInAt === null) {
            setNextCheckInAt(
                Date.now() + settings.checkInIntervalMinutes * 60_000
            );
            return;
        }

        const delay = Math.max(0, nextCheckInAt - Date.now());

        // Selecting fresh messages whenever a new check-in appears.
const timeout = window.setTimeout(() => {
    setCheckInMessage(
        CHECK_IN_MESSAGES[
            Math.floor(Math.random() * CHECK_IN_MESSAGES.length)
        ]
    );

    setCheckInResponse(
            CHECK_IN_RESPONSES[
                Math.floor(Math.random() * CHECK_IN_RESPONSES.length)
            ]
        );

        setCheckInOpen(true);

        if (settings.checkInSound) {
            playSound(740);
        }
    }, delay);

        return () => window.clearTimeout(timeout);
    }, [
        activeTaskId,
        activeSessionStart,
        settings.checkInEnabled,
        settings.checkInIntervalMinutes,
        settings.checkInSound,
        checkInOpen,
        nextCheckInAt,
    ]);

    // Updating a setting while preserving the other preferences.
    function updateSetting(key, value) {
        setSettings((previous) => ({
            ...previous,
            [key]: value,
        }));
    }

    // Adding a new task with an empty session history.
    function addTask(event) {
        event.preventDefault();

        const trimmedTitle = title.trim();
        if (!trimmedTitle) return;

        const task = {
            id: crypto.randomUUID(),
            title: trimmedTitle,
            description: description.trim(),
            createdAt: Date.now(),
            completedAt: null,
            sessions: [],
        };

        setTasks((previous) => [...previous, task]);
        setTitle("");
        setDescription("");
    }

    // Starting a new focus session with its initial timestamp.
    function startTask(id) {
        if (activeTaskId !== null) return;

        setTasks((previous) =>
            previous.map((task) =>
                task.id === id
                    ? {
                          ...task,
                          sessions: [
                              ...task.sessions,
                              { start: Date.now(), end: null },
                          ],
                      }
                    : task
            )
        );

        if (settings.sound) playSound(660);
    }

    // Ending the active session without discarding previous sessions.
    function endTask(id) {
        setTasks((previous) =>
            previous.map((task) =>
                task.id === id
                    ? {
                          ...task,
                          sessions: task.sessions.map((session) =>
                              session.end === null
                                  ? { ...session, end: Date.now() }
                                  : session
                          ),
                      }
                    : task
            )
        );

        if (id === activeTaskId) {
            setCheckInOpen(false);
            setNextCheckInAt(null);
        }

        if (settings.sound) playSound(440);
    }

    // Completing a task while safely closing any active session.
    function completeTask(id) {
        const completedAt = Date.now();

        setTasks((previous) =>
            previous.map((task) =>
                task.id === id
                    ? {
                          ...task,
                          completedAt,
                          sessions: task.sessions.map((session) =>
                              session.end === null
                                  ? { ...session, end: completedAt }
                                  : session
                          ),
                      }
                    : task
            )
        );

        if (id === activeTaskId) {
            setCheckInOpen(false);
            setNextCheckInAt(null);
        }

        if (settings.sound) playSound(880);
    }

    // Removing tasks from the persisted list.
    function deleteTask(id) {
        if (!window.confirm("Delete this task and its session history?")) {
            return;
        }

        setTasks((previous) =>
            previous.filter((task) => task.id !== id)
        );

        if (id === activeTaskId) {
            setCheckInOpen(false);
            setNextCheckInAt(null);
        }
    }

    // Updating a task title without affecting its session history.
    function editTask(id, newTitle) {
        setTasks((previous) =>
            previous.map((task) =>
                task.id === id
                    ? { ...task, title: newTitle }
                    : task
            )
        );
    }

    // Selecting a different random focus affirmation.
    function newAffirmation() {
        const available = AFFIRMATIONS.filter(
            (message) => message !== affirmation
        );

        setAffirmation(
            available[Math.floor(Math.random() * available.length)]
        );
    }

    // Dismissing a check-in and beginning a fresh countdown.
    function dismissCheckIn() {
        setCheckInOpen(false);

        setNextCheckInAt(
            activeTask && settings.checkInEnabled
                ? Date.now() + settings.checkInIntervalMinutes * 60_000
                : null
        );
    }

    // Calculating the total accumulated focus time across all tasks.
    const totalFocusTime = tasks.reduce(
        (total, task) =>
            total +
            task.sessions.reduce(
                (sum, session) =>
                    sum + (session.end ?? now) - session.start,
                0
            ),
        0
    );

    const totalMinutes = Math.floor(totalFocusTime / 60_000);
    const completedCount = tasks.filter(
        (task) => task.completedAt
    ).length;

    return (
        <main className="focus-page">
            <header className="focus-header">
                <div>
                    <span className="focus-eyebrow">FOCUS OR ELSE</span>
                    <h1>Nag Buddy</h1>
                    <p>Buddy that will make you focus</p>
                </div>

                <label className="sound-setting">
                    <input
                        type="checkbox"
                        checked={settings.sound}
                        onChange={(event) =>
                            updateSetting("sound", event.target.checked)
                        }
                    />
                    Make noise
                </label>
            </header>

            <section className="focus-stats">
                <div>
                    <strong>{totalMinutes}</strong>
                    <span>Minutes focused</span>
                </div>
                <div>
                    <strong>{completedCount}</strong>
                    <span>Things completed</span>
                </div>
                <div>
                    <strong>{tasks.length - completedCount}</strong>
                    <span>Things remaining</span>
                </div>
            </section>

            <div className="focus-dashboard">
                <section className="focus-task-column">
                    <TaskList
                        tasks={tasks}
                        activeTaskId={activeTaskId}
                        now={now}
                        onStart={startTask}
                        onEnd={endTask}
                        onComplete={completeTask}
                        onDelete={deleteTask}
                        onEdit={editTask}
                    />
                </section>

                <aside className="focus-sidebar">
                    <section className="affirmation-card">
                        <span className="focus-eyebrow">
                            A QUAINT LITTLE REMINDER
                        </span>
                        <p>{affirmation}</p>
                        <button onClick={newAffirmation}>
                            Click for another reminder ↗
                        </button>
                    </section>

                    {activeTask && (
                        <section className="active-session">
                            <span className="focus-eyebrow">
                                CURRENTLY FOCUSING ON
                            </span>
                            <h2>{activeTask.title}</h2>
                            <strong>
                                {formatElapsed(now - activeSessionStart)}
                            </strong>
                            <button onClick={() => endTask(activeTask.id)}>
                                End focus session
                            </button>
                        </section>
                    )}

                    <section className="add-task-section">
                        <h2>Add something to do</h2>

                        <form className="add-task-form" onSubmit={addTask}>
                            <input
                                type="text"
                                placeholder="Name of the task"
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                required
                            />

                            <input
                                type="text"
                                placeholder="Optional task description"
                                value={description}
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                            />

                            <button type="submit">+ Add task</button>
                        </form>
                    </section>

                    <section className="check-in-settings">
                        <div className="check-in-settings-heading">
                            <h2>Focus check-ins</h2>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={settings.checkInEnabled}
                                    onChange={(event) =>
                                        updateSetting(
                                            "checkInEnabled",
                                            event.target.checked
                                        )
                                    }
                                />
                                Enable
                            </label>
                        </div>

                        <p>
                            I'll occasionally nag you if you let me.
                        </p>

                        <label className="check-in-field">
                            <span>Interval (minutes)</span>
                            <input
                                type="number"
                                min="1"
                                max="180"
                                value={settings.checkInIntervalMinutes}
                                disabled={!settings.checkInEnabled}
                                onChange={(event) => {
                                    const value = Math.max(
                                        1,
                                        Math.min(180, Number(event.target.value) || 1)
                                    );

                                    updateSetting("checkInIntervalMinutes", value);

                                    if (activeTask) {
                                        setNextCheckInAt(Date.now() + value * 60_000);
                                    }
                                }}
                            />
                        </label>

                        <label className="check-in-field">
                            <span>Reminder message</span>
                            <textarea
                                value={settings.checkInMessage}
                                disabled={!settings.checkInEnabled}
                                rows="3"
                                maxLength="180"
                                onChange={(event) =>
                                    updateSetting(
                                        "checkInMessage",
                                        event.target.value
                                    )
                                }
                            />
                        </label>

                        <label className="check-in-sound-setting">
                            <input
                                type="checkbox"
                                checked={settings.checkInSound}
                                disabled={!settings.checkInEnabled}
                                onChange={(event) =>
                                    updateSetting(
                                        "checkInSound",
                                        event.target.checked
                                    )
                                }
                            />
                            Play a sound with check-ins
                        </label>
                    </section>
                </aside>
            </div>

            <footer className="focus-footer">
                The time you spent reading this footer could've been spent on something important.
            </footer>

            {checkInOpen && activeTask && (
                <div className="check-in-overlay">
                    <section
                        className="check-in-popup"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="check-in-title"
                    >
                        <span className="focus-eyebrow">
                            CHECK IN
                        </span>
                        <h2 id="check-in-title">{checkInMessage}</h2>
                        <p>
                            You're currently working on{" "}
                            <strong>{activeTask.title}</strong>.
                        </p>
                        <button
                            type="button"
                            autoFocus
                            onClick={dismissCheckIn}
                        >
                            Yes, I'm focused
                        </button>
                    </section>
                </div>
            )}
        </main>
    );
}
