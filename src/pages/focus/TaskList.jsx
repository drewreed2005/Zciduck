
import { useState } from "react";

// formatting elapsed milliseconds into a readable duration.
function formatDuration(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [hours, minutes, seconds]
        .map((value) => String(value).padStart(2, "0"))
        .join(":");
}

// calculating accumulated time across all completed sessions.
function getTaskDuration(task, now) {
    return task.sessions.reduce((total, session) => {
        const end = session.end ?? now;
        return total + Math.max(0, end - session.start);
    }, 0);
}

export default function TaskList({
    tasks,
    activeTaskId,
    now,
    onStart,
    onEnd,
    onComplete,
    onDelete,
    onEdit,
}) {
    const [editingId, setEditingId] = useState(null);
    const [editTitle, setEditTitle] = useState("");

    // preparing an existing task for inline editing.
    function beginEditing(task) {
        setEditingId(task.id);
        setEditTitle(task.title);
    }

    // Saving edited task information.
    function saveEditing(id) {
        const title = editTitle.trim();

        if (title) {
            onEdit(id, title);
        }

        setEditingId(null);
    }

    const activeTasks = tasks.filter((task) => !task.completedAt);
    const completedTasks = tasks.filter((task) => task.completedAt);

    // rendering individual task cards with their session controls.
    function renderTask(task) {
        const isActive = activeTaskId === task.id;
        const isEditing = editingId === task.id;
        const duration = getTaskDuration(task, now);

        return (
            <article
                key={task.id}
                className={`task-card ${isActive ? "task-active" : ""}`}
            >
                <div className="task-main">
                    {isEditing ? (
                        <form
                            className="task-edit-form"
                            onSubmit={(event) => {
                                event.preventDefault();
                                saveEditing(task.id);
                            }}
                        >
                            <input
                                autoFocus
                                value={editTitle}
                                onChange={(event) =>
                                    setEditTitle(event.target.value)
                                }
                                aria-label="Edit task title"
                            />
                            <button type="submit">Save</button>
                            <button
                                type="button"
                                onClick={() => setEditingId(null)}
                            >
                                Cancel
                            </button>
                        </form>
                    ) : (
                        <>
                            <div className="task-heading">
                                <h3>{task.title}</h3>
                                {isActive && (
                                    <span className="active-indicator">
                                        Focusing
                                    </span>
                                )}
                            </div>

                            {task.description && (
                                <p className="task-description">
                                    {task.description}
                                </p>
                            )}

                            <div className="task-duration">
                                Time spent: {formatDuration(duration)}
                            </div>
                        </>
                    )}
                </div>

                {!isEditing && (
                    <div className="task-actions">
                        {!task.completedAt && (
                            <>
                                {isActive ? (
                                    <button
                                        className="task-button end-button"
                                        onClick={() => onEnd(task.id)}
                                    >
                                        End session
                                    </button>
                                ) : (
                                    <button
                                        className="task-button start-button"
                                        disabled={activeTaskId !== null}
                                        onClick={() => onStart(task.id)}
                                        title={
                                            activeTaskId !== null
                                                ? "End your current session first"
                                                : "Start focusing on this task"
                                        }
                                    >
                                        Start
                                    </button>
                                )}

                                <button
                                    className="icon-button"
                                    onClick={() => onComplete(task.id)}
                                    title="Mark completed"
                                    aria-label={`Complete ${task.title}`}
                                >
                                    ✓
                                </button>

                                <button
                                    className="icon-button"
                                    onClick={() => beginEditing(task)}
                                    title="Edit task"
                                    aria-label={`Edit ${task.title}`}
                                >
                                    ✎
                                </button>
                            </>
                        )}

                        <button
                            className="icon-button delete-button"
                            onClick={() => onDelete(task.id)}
                            title="Delete task"
                            aria-label={`Delete ${task.title}`}
                        >
                            ×
                        </button>
                    </div>
                )}
            </article>
        );
    }

    return (
        <div className="task-list">
            <section className="task-section">
                <div className="section-heading">
                    <h2>To do</h2>
                    <span>{activeTasks.length}</span>
                </div>

                {activeTasks.length > 0 ? (
                    activeTasks.map(renderTask)
                ) : (
                    <p className="empty-message">
                        There's nothing on to the to do list.<br/>Add something and get to work.
                    </p>
                )}
            </section>

            {completedTasks.length > 0 && (
                <section className="task-section completed-section">
                    <div className="section-heading">
                        <h2>Completed</h2>
                        <span>{completedTasks.length}</span>
                    </div>

                    {completedTasks.map(renderTask)}
                </section>
            )}
        </div>
    );
}
