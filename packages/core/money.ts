const KOBO_PER_NAIRA = 100n;

function assertSafeKobo(amountKobo: number): bigint {
  if (!Number.isSafeInteger(amountKobo) || amountKobo < 0) {
    throw new RangeError("Amount must be a non-negative safe integer in kobo.");
  }

  return BigInt(amountKobo);
}

export function formatNaira(amountKobo: number): string {
  const amount = assertSafeKobo(amountKobo);
  const naira = amount / KOBO_PER_NAIRA;
  const kobo = (amount % KOBO_PER_NAIRA).toString().padStart(2, "0");
  const groupedNaira = new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 0,
  }).format(naira);

  return `₦${groupedNaira}.${kobo}`;
}

export function parseNairaToKobo(input: string): number | null {
  const normalized = input.trim();
  const match = /^(\d+)(?:\.(\d{0,2}))?$/.exec(normalized);

  if (!match) {
    return null;
  }

  const wholeNaira = BigInt(match[1]);
  const kobo = BigInt((match[2] ?? "").padEnd(2, "0") || "0");
  const amountKobo = wholeNaira * KOBO_PER_NAIRA + kobo;

  if (amountKobo > BigInt(Number.MAX_SAFE_INTEGER)) {
    return null;
  }

  return Number(amountKobo);
}
