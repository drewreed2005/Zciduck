
import { useEffect, useRef, useState } from "react";
import story from "./story.json";
import DialogueRenderer from "./DialogueRenderer.jsx";
import "./story.css";

const TYPEWRITER_INTERVAL = 85;
const DEFAULT_TRANSITION_DURATION = 800;

export default function StoryPage() {
    const [screen, setScreen] = useState("start");
    const [currentNodeId, setCurrentNodeId] = useState(story.start);
    const [visibleLength, setVisibleLength] = useState(0);
    const [transition, setTransition] = useState(null);

    const audioRef = useRef(null);
    const transitionTimerRef = useRef(null);

    const currentNode = story.nodes[currentNodeId];
    const fullText = currentNode?.text ?? "";

    // Splitting dialogue into words and their following whitespace
    const textChunks = fullText.match(/\S+\s*|\s+/g) ?? [];

    // Calculating how much text has been revealed without splitting words
    const visibleText = textChunks
        .slice(0, visibleLength)
        .join("");

    const typing = visibleLength < textChunks.length;

    // Resetting the typewriter whenever the active dialogue node changes
    useEffect(() => {
        setVisibleLength(0);
    }, [currentNodeId]);

    // Revealing dialogue one complete word at a time
    useEffect(() => {
        if (screen !== "story" || !typing || transition) {
            return;
        }

        const interval = window.setInterval(() => {
            setVisibleLength((length) =>
                Math.min(length + 1, textChunks.length)
            );
        }, TYPEWRITER_INTERVAL);

        return () => window.clearInterval(interval);
    }, [screen, currentNodeId, typing, textChunks.length, transition]);

    // Playing optional voice audio whenever a new dialogue node becomes active
    useEffect(() => {
        if (screen !== "story" || !currentNode?.audio) {
            return;
        }

        const audio = new Audio(currentNode.audio);
        audioRef.current = audio;

        audio.play().catch(() => {
            // Allowing the story to continue if audio is unavailable or blocked
        });

        return () => {
            audio.pause();
            audio.currentTime = 0;

            if (audioRef.current === audio) {
                audioRef.current = null;
            }
        };
    }, [screen, currentNodeId, currentNode]);

    // Clearing pending transitions when the story page unmounts
    useEffect(() => {
        return () => {
            window.clearTimeout(transitionTimerRef.current);
        };
    }, []);

    function startStory() {
        window.clearTimeout(transitionTimerRef.current);

        setTransition(null);
        setCurrentNodeId(story.start);
        setVisibleLength(0);
        setScreen("story");
    }

    function stopAudio() {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            audioRef.current = null;
        }
    }

    function finishAdvance(nextNodeId) {
        if (nextNodeId && story.nodes[nextNodeId]) {
            setCurrentNodeId(nextNodeId);
        } else {
            stopAudio();
            setScreen("end");
        }
    }

    function advanceTo(nextNodeId) {
        if (transition) {
            return;
        }

        const transitionSettings = currentNode?.transition;

        // Advancing immediately when no transition is requested
        if (transitionSettings?.type !== "fade") {
            finishAdvance(nextNodeId);
            return;
        }

        const duration = Math.max(
            0,
            transitionSettings.duration ?? DEFAULT_TRANSITION_DURATION
        );

        const color = transitionSettings.color ?? "#000000";

        if (duration === 0) {
            finishAdvance(nextNodeId);
            return;
        }

        // Covering the current scene before changing the active dialogue node
        setTransition({
            color,
            duration,
            visible: true,
        });

        transitionTimerRef.current = window.setTimeout(() => {
            finishAdvance(nextNodeId);

            // Waiting briefly before revealing the new scene
            transitionTimerRef.current = window.setTimeout(() => {
                setTransition((current) =>
                    current ? { ...current, visible: false } : null
                );

                transitionTimerRef.current = window.setTimeout(() => {
                    setTransition(null);
                }, duration / 2);
            }, 40);
        }, duration / 2);
    }

    function revealRemainingText() {
        setVisibleLength(textChunks.length);
    }

    if (screen === "start") {
        return (
            <main className="story-page">
                <div className="story-title-screen">
                    <div className="story-title-content">
                        <p className="story-eyebrow">A little Christmas story</p>
                        <h1>{story.startScreen.title}</h1>
                        <p>{story.startScreen.subtitle}</p>

                        <button
                            className="story-main-button"
                            onClick={startStory}
                        >
                            {story.startScreen.buttonText}
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    if (screen === "end") {
        return (
            <main className="story-page">
                <div className="story-title-screen story-end-screen">
                    <div className="story-title-content">
                        <p className="story-eyebrow">The end</p>
                        <h1>{story.endScreen.title}</h1>
                        <p>{story.endScreen.message}</p>

                        <button
                            className="story-main-button"
                            onClick={startStory}
                        >
                            {story.endScreen.buttonText}
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    if (!currentNode) {
        return (
            <main className="story-page">
                <div className="story-title-screen">
                    <div className="story-title-content">
                        <h1>Something went wrong</h1>
                        <p>This dialogue node could not be found.</p>
                        <button
                            className="story-main-button"
                            onClick={startStory}
                        >
                            Restart story
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="story-page">
            <DialogueRenderer
                node={currentNode}
                background={currentNode.background ?? story.background}
                characters={story.characters}
                typing={typing}
                visibleText={visibleText}
                onRevealText={revealRemainingText}
                onAdvance={advanceTo}
                onChoice={advanceTo}
            />

            {transition && (
                <div
                    className={`story-transition-overlay ${
                        transition.visible ? "is-visible" : ""
                    }`}
                    style={{
                        backgroundColor: transition.color,
                        transitionDuration: `${transition.duration / 2}ms`,
                    }}
                />
            )}
        </main>
    );
}
