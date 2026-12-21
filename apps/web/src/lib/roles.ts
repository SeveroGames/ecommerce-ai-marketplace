export type AppRole = "ADMIN" | "VENDOR" | "CUSTOMER" | "SUPPORT";

export function extractPrimaryRole(groups: string[] = []): AppRole {
    if (groups.includes("ADMIN")) return "ADMIN";
    if (groups.includes("SUPPORT")) return "SUPPORT";
    if (groups.includes("VENDOR")) return "VENDOR";
    return "CUSTOMER";
}
