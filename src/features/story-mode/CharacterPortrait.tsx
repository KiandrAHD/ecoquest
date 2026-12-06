import { getStoryCharacter } from "@/data/story-mode/characterDefinitions";
import type { PortraitExpression } from "@/domain/story-mode/worldTypes";
import { lookForCharacter } from "@/game/scenes/story/storyCharacterLook";

export type { PortraitExpression };

function hex(n: number): string {
  return `#${n.toString(16).padStart(6, "0")}`;
}

interface CharacterPortraitProps {
  characterId?: string | null;
  expression?: PortraitExpression;
  /** Pixel size of the square portrait. */
  size?: number;
  className?: string;
}

/** Facial features per expression (coordinates in a 120x120 bust viewBox). */
function FaceFeatures({ expression, skin }: { expression: PortraitExpression; skin: string }) {
  const ink = "#2b2118";
  switch (expression) {
    case "happy":
      return (
        <g stroke={ink} strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M42 62 Q48 55 54 62" />
          <path d="M66 62 Q72 55 78 62" />
          <path d="M48 78 Q60 90 72 78" fill={skin} />
        </g>
      );
    case "sad":
      return (
        <g stroke={ink} strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M42 54 L54 58" />
          <path d="M78 54 L66 58" />
          <circle cx="48" cy="64" r="2.4" fill={ink} stroke="none" />
          <circle cx="72" cy="64" r="2.4" fill={ink} stroke="none" />
          <path d="M50 84 Q60 77 70 84" />
        </g>
      );
    case "surprised":
      return (
        <g fill={ink}>
          <circle cx="48" cy="62" r="3.4" />
          <circle cx="72" cy="62" r="3.4" />
          <ellipse cx="60" cy="82" rx="4.5" ry="5.5" fill="#7a3a2e" />
        </g>
      );
    case "concerned":
      return (
        <g stroke={ink} strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M42 56 Q48 52 54 56" />
          <path d="M66 58 L78 55" />
          <circle cx="48" cy="64" r="2.4" fill={ink} stroke="none" />
          <circle cx="72" cy="64" r="2.4" fill={ink} stroke="none" />
          <path d="M52 82 L68 82" />
        </g>
      );
    case "angry":
      return (
        <g stroke={ink} strokeWidth="2.6" strokeLinecap="round" fill="none">
          <path d="M40 54 L56 60" />
          <path d="M80 54 L64 60" />
          <circle cx="48" cy="65" r="2.4" fill={ink} stroke="none" />
          <circle cx="72" cy="65" r="2.4" fill={ink} stroke="none" />
          <path d="M50 85 Q60 78 70 85" />
        </g>
      );
    case "thinking":
      return (
        <g stroke={ink} strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M42 54 Q48 51 54 54" />
          <path d="M66 57 L78 57" />
          <circle cx="50" cy="63" r="2.4" fill={ink} stroke="none" />
          <circle cx="72" cy="63" r="2.4" fill={ink} stroke="none" />
          <path d="M54 83 Q63 80 70 83" />
        </g>
      );
    default:
      return (
        <g fill={ink}>
          <circle cx="48" cy="62" r="2.6" />
          <circle cx="72" cy="62" r="2.6" />
          <path d="M52 82 L68 82" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
  }
}

function Hair({ style, color }: { style: string; color: string }) {
  if (style === "long") {
    return (
      <g fill={color}>
        <path d="M32 32 Q60 12 88 32 L90 78 L78 78 L76 44 Q60 34 44 44 L42 78 L30 78 Z" />
      </g>
    );
  }
  if (style === "bun") {
    return (
      <g fill={color}>
        <circle cx="60" cy="22" r="8" />
        <path d="M36 40 Q60 22 84 40 L84 48 Q60 36 36 48 Z" />
      </g>
    );
  }
  if (style === "cap") {
    return (
      <g>
        <path d="M34 44 Q60 22 86 44 L86 50 L34 50 Z" fill={color} />
        <rect x="30" y="48" width="60" height="7" rx="3" fill="#3f7a52" />
      </g>
    );
  }
  if (style === "hat") {
    return (
      <g>
        <rect x="28" y="44" width="64" height="8" rx="3" fill={color} />
        <path d="M42 44 Q60 22 78 44 Z" fill={color} />
      </g>
    );
  }
  if (style === "bald") return null;
  return <path d="M36 44 Q60 24 84 44 L84 52 Q60 38 36 52 Z" fill={color} />;
}

/**
 * Data-driven character portrait (head-and-shoulders bust SVG).
 * Colours and hair come from the centralized character registry via the same
 * deterministic look used in the Phaser world, so a character always matches.
 * Unknown characters and narration fall back to a parchment portrait.
 */
export function CharacterPortrait({ characterId, expression = "neutral", size = 96, className = "" }: CharacterPortraitProps) {
  const character = characterId ? getStoryCharacter(characterId) : undefined;

  if (!character) {
    // Narration / unknown speaker fallback: parchment note.
    return (
      <svg viewBox="0 0 120 120" width={size} height={size} className={className} role="img" aria-label="Narasi">
        <rect x="4" y="4" width="112" height="112" rx="20" fill="#f7efda" stroke="#3f7a52" strokeWidth="3" />
        <path d="M36 40 H84 M36 56 H84 M36 72 H68" stroke="#8a6a4a" strokeWidth="4" strokeLinecap="round" />
        <circle cx="60" cy="92" r="3" fill="#c96a4a" />
      </svg>
    );
  }

  const look = lookForCharacter(character.id, character.accent);
  const background = character.portrait?.background ?? "#eef6e9";
  const ring = character.portrait?.ring ?? character.accent;
  const skin = hex(look.skin);
  const hair = hex(look.hair);
  const shirt = hex(look.shirt);
  const shirtShade = hex(look.shirtShade);

  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={className} role="img" aria-label={`Potret ${character.name}`}>
      <rect x="4" y="4" width="112" height="112" rx="20" fill={background} stroke={ring} strokeWidth="3" />
      {/* Torso / clothing */}
      <path d="M28 116 L32 92 Q60 78 88 92 L92 116 Z" fill={shirtShade} />
      <path d="M34 116 L38 96 Q60 84 82 96 L86 116 Z" fill={shirt} />
      <rect x="44" y="96" width="32" height="6" rx="3" fill={ring} opacity="0.85" />
      {/* Neck */}
      <rect x="52" y="76" width="16" height="16" rx="5" fill={hex(look.skinShade)} />
      {/* Head */}
      <ellipse cx="60" cy="58" rx="26" ry="28" fill={skin} />
      <Hair style={look.hairStyle} color={hair} />
      {/* Ears */}
      <circle cx="34" cy="62" r="5" fill={skin} stroke={hex(look.skinShade)} strokeWidth="1.5" />
      <circle cx="86" cy="62" r="5" fill={skin} stroke={hex(look.skinShade)} strokeWidth="1.5" />
      {/* Blush */}
      <ellipse cx="42" cy="72" rx="5" ry="3" fill="#e79b8a" opacity="0.45" />
      <ellipse cx="78" cy="72" rx="5" ry="3" fill="#e79b8a" opacity="0.45" />
      <FaceFeatures expression={expression} skin={skin} />
    </svg>
  );
}
