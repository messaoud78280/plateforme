/** Illustrations techniques de la vitrine. Schémas d’aide à la lecture, non utilisables comme plans d’exécution. */

type MissionId =
  | "faisabilite"
  | "releves"
  | "estimation"
  | "avant-achat"
  | "consultation"
  | "pilotage"
  | "reception";

export function MissionDrawing({ id }: { id: MissionId }) {
  return (
    <figure className="vt-drawing">
      <svg viewBox="0 0 640 420" role="img" aria-label="Illustration technique de la mission sélectionnée">
        <rect width="640" height="420" fill="#ffffff" />
        <rect x="24" y="24" width="592" height="372" fill="#f5f5f7" stroke="#d2d2d7" />
        {id === "faisabilite" ? <Feasibility /> : null}
        {id === "releves" ? <Survey /> : null}
        {id === "estimation" ? <Estimate /> : null}
        {id === "avant-achat" ? <Purchase /> : null}
        {id === "consultation" ? <Consult /> : null}
        {id === "pilotage" ? <Pilot /> : null}
        {id === "reception" ? <Reception /> : null}
      </svg>
      <figcaption>Schéma illustratif d’aide à la lecture, hors plan d’exécution.</figcaption>
    </figure>
  );
}

function Feasibility() {
  return (
    <g fill="none" stroke="#1d1d1f" strokeWidth="1.6">
      <rect x="80" y="90" width="280" height="200" />
      <polygon points="80,90 220,48 360,90" />
      <rect x="130" y="150" width="50" height="40" />
      <rect x="250" y="150" width="50" height="40" />
      <rect x="195" y="210" width="42" height="80" />
      <path d="M400 120h140M400 160h110M400 200h130M400 240h90" />
      <circle cx="470" cy="300" r="28" stroke="#0066cc" />
      <path d="M458 300h24M470 288v24" stroke="#0066cc" />
    </g>
  );
}

function Survey() {
  return (
    <g fill="none" stroke="#1d1d1f" strokeWidth="1.5">
      <path d="M70 320h500" />
      <path d="M110 320V140h90v180M250 320V100h140v220M440 320V170h90v150" />
      <path d="M110 140h90M250 100h140M440 170h90" />
      <path d="M120 180h40M270 150h50M455 210h40" />
      <path d="M300 70v20M300 80h70" stroke="#0066cc" />
      <text x="378" y="86" fill="#0066cc" fontSize="16" stroke="none">
        8,40 m
      </text>
    </g>
  );
}

function Estimate() {
  return (
    <g>
      <g fill="none" stroke="#1d1d1f" strokeWidth="1.4">
        <rect x="70" y="70" width="500" height="270" />
        <path d="M70 120h500M70 170h500M70 220h500M70 270h500M250 70v270M430 70v270" />
      </g>
      <text x="90" y="102" fill="#515154" fontSize="15">
        Lot
      </text>
      <text x="270" y="102" fill="#515154" fontSize="15">
        Quantité
      </text>
      <text x="450" y="102" fill="#515154" fontSize="15">
        Estimation
      </text>
      <rect x="250" y="188" width="160" height="18" fill="#0066cc" opacity="0.18" />
    </g>
  );
}

function Purchase() {
  return (
    <g fill="none" stroke="#1d1d1f" strokeWidth="1.6">
      <rect x="70" y="150" width="180" height="140" />
      <polygon points="70,150 160,95 250,150" />
      <path d="M280 220h70" stroke="#0066cc" />
      <path d="M340 210l18 10-18 10" stroke="#0066cc" />
      <rect x="380" y="120" width="180" height="170" />
      <polygon points="380,120 470,70 560,120" />
      <rect x="430" y="210" width="36" height="80" fill="#0066cc" stroke="none" />
      <text x="92" y="320" fill="#515154" fontSize="15" stroke="none">
        État existant
      </text>
      <text x="404" y="320" fill="#515154" fontSize="15" stroke="none">
        Projection
      </text>
    </g>
  );
}

function Consult() {
  return (
    <g fill="none" stroke="#1d1d1f" strokeWidth="1.5">
      <rect x="80" y="80" width="150" height="230" />
      <rect x="245" y="80" width="150" height="230" />
      <rect x="410" y="80" width="150" height="230" />
      <path d="M100 120h110M265 120h110M430 120h110M100 160h90M265 160h110M430 160h80" />
      <path d="M100 250h110M265 250h110" />
      <path d="M430 240h90" stroke="#0066cc" />
      <circle cx="485" cy="270" r="16" stroke="#0066cc" />
    </g>
  );
}

function Pilot() {
  return (
    <g>
      {[
        ["Préparation", 80, 90],
        ["Gros œuvre", 160, 180],
        ["Second œuvre", 260, 250],
        ["Finitions", 360, 150],
        ["Réception", 430, 90],
      ].map(([label, y, width]) => (
        <g key={String(label)}>
          <text x="56" y={Number(y) + 14} fill="#515154" fontSize="14">
            {label}
          </text>
          <rect x="180" y={Number(y)} width={Number(width)} height="18" fill="#0066cc" />
        </g>
      ))}
    </g>
  );
}

function Reception() {
  return (
    <g fill="none" stroke="#1d1d1f" strokeWidth="1.5">
      <rect x="90" y="70" width="460" height="270" />
      <path d="M90 120h460M90 170h460M90 220h460M90 270h460" />
      <path d="M120 145h80M120 195h80M120 245h80" />
      <circle cx="470" cy="145" r="10" stroke="#0066cc" />
      <path d="M464 145l5 5 10-12" stroke="#0066cc" />
      <circle cx="470" cy="195" r="10" />
      <circle cx="470" cy="245" r="10" />
    </g>
  );
}

const POINTS: Array<{ name: string; x: number; y: number; major?: boolean }> = [
  { name: "Guyancourt", x: 292, y: 214, major: true },
  { name: "Versailles", x: 338, y: 158, major: true },
  { name: "Saint-Quentin-en-Yvelines", x: 268, y: 228 },
  { name: "Montigny-le-Bretonneux", x: 274, y: 206 },
  { name: "Voisins-le-Bretonneux", x: 304, y: 228 },
  { name: "Bois-d’Arcy", x: 312, y: 184 },
  { name: "Saint-Cyr-l’École", x: 322, y: 170 },
  { name: "Plaisir", x: 236, y: 176 },
  { name: "Élancourt", x: 246, y: 206 },
  { name: "Maurepas", x: 222, y: 214 },
  { name: "Trappes", x: 258, y: 236 },
  { name: "Le Chesnay-Rocquencourt", x: 336, y: 142 },
  { name: "Vélizy-Villacoublay", x: 368, y: 176 },
  { name: "Rambouillet", x: 214, y: 292 },
];

export function YvelinesMap() {
  return (
    <figure className="vt-carto">
      <svg viewBox="0 0 520 420" role="img" aria-label="Schéma d’orientation des Yvelines autour de Guyancourt">
        <rect width="520" height="420" fill="#f5f5f7" />
        <path
          d="M118 92c28-22 62-34 104-36 38-2 70 8 98 22 18 8 40 10 58 4 22-8 40 2 48 20 10 22 8 46-4 66-10 16-8 34 4 48 10 12 8 28-6 40-16 14-38 22-58 34-22 14-40 36-48 60-8 22-28 38-54 44-34 8-78 2-112-16-28-14-50-38-62-66-14-32-16-70-4-102 10-28 16-58 36-78z"
          fill="#ffffff"
          stroke="#1d1d1f"
          strokeWidth="1.6"
        />
        <path d="M168 128c36-8 78-6 118 8 28 10 54 8 86-6" fill="none" stroke="#d2d2d7" strokeWidth="7" />
        <text x="36" y="42" fill="#515154" fontSize="12">
          Nord
        </text>
        <path d="M52 50v22" stroke="#1d1d1f" strokeWidth="1.4" />
        <path d="M48 56l4-8 4 8" fill="none" stroke="#1d1d1f" strokeWidth="1.4" />
        {POINTS.map((point) => (
          <g key={point.name}>
            <circle cx={point.x} cy={point.y} r={point.major ? 5.5 : 3.5} fill={point.major ? "#0066cc" : "#1d1d1f"} />
            {point.major ? (
              <text x={point.x + 8} y={point.y - 8} fill="#1d1d1f" fontSize="13" fontWeight="650">
                {point.name}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
      <figcaption>
        Zone d’intervention prioritaire autour de Guyancourt et Versailles. Schéma d’orientation, non cadastral.
      </figcaption>
    </figure>
  );
}
