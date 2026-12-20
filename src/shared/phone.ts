// Numéro de téléphone (US-08, US-29, #58), commun aux formulaires et à l'API.
// Facultatif ; s'il est rempli, deux formes sont acceptées :
// - un numéro français à 10 chiffres commençant par 0 : 06 12 34 56 78 ;
// - un numéro international : + puis indicatif pays, 8 à 15 chiffres en tout (norme E.164),
//   par exemple +33 6 12 34 56 78 (9 chiffres après +33, comme en France).
// Il est enregistré et affiché groupé par deux chiffres, sous la forme de formatPhone.

const NATIONAL_DIGITS = 10;
const INTERNATIONAL_MIN_DIGITS = 8;
const INTERNATIONAL_MAX_DIGITS = 15;

/** Longueur maximale du numéro mis en forme (+, 15 chiffres et les espaces). */
export const PHONE_MAX_LENGTH = 23;

export const PHONE_EXAMPLE = "Ex. : 06 12 34 56 78 ou +33 6 12 34 56 78";

export const INVALID_PHONE_MESSAGE =
  "Le numéro de téléphone n'est pas valide : 10 chiffres commençant par 0 (06 12 34 56 78), ou + suivi de l'indicatif du pays (+33 6 12 34 56 78).";

// Indicatifs pays à 1 et 2 chiffres (E.164) ; les autres en ont 3. Aucun indicatif n'est
// le début d'un autre : les premiers chiffres suffisent à le reconnaître.
const ONE_DIGIT_CODES = new Set(["1", "7"]);
const TWO_DIGIT_CODES = new Set(
  "20 27 30 31 32 33 34 36 39 40 41 43 44 45 46 47 48 49 51 52 53 54 55 56 57 58 60 61 62 63 64 65 66 81 82 84 86 90 91 92 93 94 95 98".split(" "),
);

function countryCodeLength(digits: string): number {
  if (ONE_DIGIT_CODES.has(digits.slice(0, 1))) return 1;
  return TWO_DIGIT_CODES.has(digits.slice(0, 2)) ? 2 : 3;
}

/** Groupes de deux chiffres ; fromEnd laisse le chiffre isolé au début (6 12 34 56 78). */
function pairs(digits: string, fromEnd: boolean): string {
  const groups: string[] = [];
  let i = 0;
  if (fromEnd && digits.length % 2 === 1) {
    groups.push(digits[0]);
    i = 1;
  }
  for (; i < digits.length; i += 2) groups.push(digits.slice(i, i + 2));
  return groups.join(" ");
}

/**
 * Mise en forme pendant la saisie : seuls le + de tête et les chiffres sont gardés
 * (les lettres disparaissent), dans la limite du nombre de chiffres, groupés par deux.
 */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (!value.trimStart().startsWith("+")) return pairs(digits.slice(0, NATIONAL_DIGITS), false);

  const all = digits.slice(0, INTERNATIONAL_MAX_DIGITS);
  const code = all.slice(0, countryCodeLength(all));
  const rest = all.slice(code.length);
  return rest ? `+${code} ${pairs(rest, true)}` : `+${code}`;
}

export function isValidPhone(phone: string): boolean {
  const text = phone.trim();
  // Le serveur ne corrige pas : lettres ou + au milieu rendent le numéro invalide.
  if (!/^\+?[0-9 .()-]+$/.test(text)) return false;

  const digits = text.replace(/\D/g, "");
  if (!text.startsWith("+")) return digits.length === NATIONAL_DIGITS && digits.startsWith("0");

  if (digits.startsWith("0")) return false;
  if (digits.startsWith("33")) return digits.length === 11 && digits[2] !== "0";
  return digits.length >= INTERNATIONAL_MIN_DIGITS && digits.length <= INTERNATIONAL_MAX_DIGITS;
}

/** Numéro valide → sa forme enregistrée (06 12 34 56 78) ; sinon null. */
export function normalizePhone(phone: string): string | null {
  return isValidPhone(phone) ? formatPhone(phone) : null;
}
