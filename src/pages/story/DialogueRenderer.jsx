
export default function DialogueRenderer({
    node,
    background,
    characters,
    onAdvance,
    onChoice,
    typing,
    visibleText,
    onRevealText,
}) {
    const character = characters[node.speaker] ?? {};
    const portrait = node.portrait ?? character.sprite;

    // Positioning each portrait independently of the dialogue box
    const position = node.position ?? "center";
    const transform = node.transform ?? {};

    const portraitStyle = {
        left:
            position === "left"
                ? "20%"
                : position === "right"
                  ? "80%"
                  : "50%",
        transform: [
            "translateX(-50%)",
            `translateY(${transform.y ?? 0}px)`,
            `scale(${transform.scale ?? 1})`,
            `rotate(${transform.rotate ?? 0}deg)`,
        ].join(" "),
    };

    function handleDialogueClick() {
        // Revealing the remaining text before advancing prevents skipped dialogue
        if (typing) {
            onRevealText();
            return;
        }

        if (node.choices?.length) {
            return;
        }

        onAdvance(node.next);
    }

    return (
        <div
            className="story-stage"
            style={{
                backgroundImage: background
                    ? `linear-gradient(rgba(20, 20, 30, 0.15), rgba(20, 20, 30, 0.25)), url("${background}")`
                    : undefined,
            }}
        >
            {portrait && (
                <img
                    className={`story-portrait story-portrait-${position}`}
                    src={portrait}
                    alt={character.name ?? node.speaker}
                    style={portraitStyle}
                    onError={(event) => {
                        // Hiding unavailable portraits keeps the dialogue usable without matching assets
                        event.currentTarget.style.display = "none";
                    }}
                />
            )}

            <div className="story-dialogue-area">
                <div
                    className="story-dialogue-box"
                    onClick={handleDialogueClick}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            handleDialogueClick();
                        }
                    }}
                    aria-label="Advance dialogue"
                >
                    {node.showSpeaker !== false && (character.name || node.speaker) && (
                        <div className="story-speaker">
                            {character.name ?? node.speaker}
                        </div>
                    )}

                    <p className="story-dialogue-text">
                        {visibleText}
                        {typing && <span className="story-cursor">▌</span>}
                    </p>

                    {!typing && !node.choices?.length && (
                        <span className="story-continue">
                            Tap to continue ▼
                        </span>
                    )}
                </div>

                {!typing && node.choices?.length > 0 && (
                    <div className="story-choices">
                        {node.choices.map((choice, index) => (
                            <button
                                key={`${choice.next}-${index}`}
                                className="story-choice"
                                onClick={() => onChoice(choice.next)}
                            >
                                {choice.text}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
