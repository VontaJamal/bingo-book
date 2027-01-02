/** Whether a database's address is on this computer. */
export const isLocalDatabase = (address: string) => URL.canParse(address) && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(address).hostname);
