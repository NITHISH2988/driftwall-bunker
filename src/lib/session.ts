export type Channel = "stable" | "beta" | "nightly";
export type Edition = "2015" | "2018" | "2021" | "2024";
export type Mode = "debug" | "release";
export type CrateType = "bin" | "lib";

export type Settings = {
  channel: Channel;
  edition: Edition;
  mode: Mode;
  crateType: CrateType;
  backtrace: boolean;
  tests: boolean;
};

export const defaultSettings: Settings = {
  channel: "stable",
  edition: "2024",
  mode: "debug",
  crateType: "bin",
  backtrace: false,
  tests: false,
};

const STORAGE_KEY = "kiln-session-v1";

export type Session = {
  code: string;
  settings: Settings;
  exampleId: string | null;
};

const channels: Channel[] = ["stable", "beta", "nightly"];
const editions: Edition[] = ["2015", "2018", "2021", "2024"];
const modes: Mode[] = ["debug", "release"];
const crates: CrateType[] = ["bin", "lib"];

function oneOf<T extends string>(values: readonly T[], value: string | null): T | undefined {
  if (!value) return undefined;
  return values.find((item) => item === value);
}

export function encodeCode(code: string): string {
  const bytes = new TextEncoder().encode(code);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}

export function decodeCode(input: string): string {
  const pad = input.length % 4 === 0 ? "" : "=".repeat(4 - (input.length % 4));
  const b64 = input.replaceAll("-", "+").replaceAll("_", "/") + pad;
  const binary = atob(b64);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function buildHash(code: string, settings: Settings): string {
  const params = new URLSearchParams();
  params.set("c", encodeCode(code));
  params.set("ch", settings.channel);
  params.set("ed", settings.edition);
  params.set("mode", settings.mode);
  params.set("crate", settings.crateType);
  params.set("bt", settings.backtrace ? "1" : "0");
  params.set("t", settings.tests ? "1" : "0");
  return params.toString();
}

export function readHash(hash: string): { code: string; settings: Settings } | null {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  const encoded = params.get("c");
  if (!encoded) return null;
  try {
    const code = decodeCode(encoded);
    if (!code) return null;
    return {
      code,
      settings: {
        channel: oneOf(channels, params.get("ch")) ?? defaultSettings.channel,
        edition: oneOf(editions, params.get("ed")) ?? defaultSettings.edition,
        mode: oneOf(modes, params.get("mode")) ?? defaultSettings.mode,
        crateType: oneOf(crates, params.get("crate")) ?? defaultSettings.crateType,
        backtrace: params.get("bt") === "1",
        tests: params.get("t") === "1",
      },
    };
  } catch {
    return null;
  }
}

export function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Session>;
    if (!parsed || typeof parsed.code !== "string") return null;
    const settings = parsed.settings;
    if (!settings) return { code: parsed.code, settings: defaultSettings, exampleId: null };
    return {
      code: parsed.code,
      exampleId: typeof parsed.exampleId === "string" ? parsed.exampleId : null,
      settings: {
        channel: oneOf(channels, settings.channel) ?? defaultSettings.channel,
        edition: oneOf(editions, settings.edition) ?? defaultSettings.edition,
        mode: oneOf(modes, settings.mode) ?? defaultSettings.mode,
        crateType: oneOf(crates, settings.crateType) ?? defaultSettings.crateType,
        backtrace: Boolean(settings.backtrace),
        tests: Boolean(settings.tests),
      },
    };
  } catch {
    return null;
  }
}

export function writeSession(session: Session) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* private mode or a full disk — the editor still works */
  }
}
