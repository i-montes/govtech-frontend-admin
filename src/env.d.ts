type Runtime = import("@astrojs/cloudflare").Runtime<Env>;

declare namespace App {
	interface Locals extends Runtime {}
}

interface ImportMetaEnv {
	readonly PUBLIC_API_URL: string;
	readonly PUBLIC_PANEL_AUTH?: "demo" | "api";
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
