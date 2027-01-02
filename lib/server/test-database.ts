/** What a test database's address has in it. The live one never does, so the live address can't slip into a copy on a computer. */
const MARK = "application_name=kageville-test";

/** Whether this address is a database on this computer, or one online that's marked as a test. */
export function isTestDatabase(address: string) {
  if (!URL.canParse(address)) return false;
  const { hostname, search } = new URL(address);
  return ["localhost", "127.0.0.1", "[::1]"].includes(hostname) || search.slice(1).split("&").includes(MARK);
}

export function checkTestDatabase(address: string | undefined) {
  if (address && !isTestDatabase(address)) throw new Error(`On a computer, DATABASE_URL has to be a test database. If it is one, add ${MARK} to the end of its address. Never add that to the live one.`);
}
