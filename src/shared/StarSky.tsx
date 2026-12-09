// Ciel étoilé en arrière-plan. À placer en premier enfant de .sb-page.
// Le ciel est fixe et statique (TP5 Green IT) : aucune animation, aucun calcul.
export default function StarSky() {
  return (
    <div className="sb-sky" aria-hidden="true">
      <div className="sb-sky__far" />
      <div className="sb-sky__near" />
    </div>
  );
}