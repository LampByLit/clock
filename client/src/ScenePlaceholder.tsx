/** Phase B replaces this with Three.js heliocentric scene. */
export function ScenePlaceholder() {
  return (
    <div className="scene" aria-hidden>
      <div className="scene-sun" />
      <div className="scene-orbit" />
      <div className="scene-earth" />
    </div>
  );
}