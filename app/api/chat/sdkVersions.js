import fs from "node:fs"
import path from "node:path"

export const SDK = "57"

const TEMPLATE_DIR = path.resolve(
    process.env.TEMPLATE_DIR || path.join(process.cwd(), "sandbox", "expo-template")
)

const readJson = (file) => {
    try {
        return JSON.parse(fs.readFileSync(file, "utf8"))
    } catch {
        return null
    }
}

const BUNDLED_CANDIDATES = [
    process.env.BUNDLED_MODULES_PATH,
    path.join(process.cwd(), "data", "bundledNativeModules.json"),
    path.join(TEMPLATE_DIR, "node_modules", "expo", "bundledNativeModules.json"),
].filter(Boolean)

let bundled = {}
for (const candidate of BUNDLED_CANDIDATES) {
    const json = readJson(candidate)
    if (json && Object.keys(json).length > 0) {
        bundled = json
        break
    }
}

const templatePkg = readJson(path.join(TEMPLATE_DIR, "package.json")) || {}
const templateDeps = { ...(templatePkg.dependencies || {}), ...(templatePkg.devDependencies || {}) }

const MANUAL = {
    "@react-navigation/native": "^7.1.0",
    "@react-navigation/native-stack": "^7.3.0",
    "@react-navigation/bottom-tabs": "^7.3.0",
    "@supabase/supabase-js": "^2.45.0",
    "date-fns": "^4.1.0",
    "zod": "^3.23.0",
}

const FONT_VERSION = "^0.4.0"

const EXPO_NAMES = [
    "expo",
    "react",
    "react-dom",
    "react-native",
    "react-native-web",
    "@expo/metro-runtime",
    "expo-status-bar",
    "expo-font",
    "expo-haptics",
    "expo-sensors",
    "expo-linear-gradient",
    "react-native-safe-area-context",
    "react-native-screens",
    "@react-native-async-storage/async-storage",
    "@expo/vector-icons",
]

const versionFor = (name) => bundled[name] ?? templateDeps[name] ?? null

export const EXPO_VERSIONS = Object.fromEntries(
    EXPO_NAMES.map((n) => [n, versionFor(n)]).filter(([, v]) => v)
)
export const JS_VERSIONS = MANUAL

const ALL = { ...EXPO_VERSIONS, ...JS_VERSIONS }
const ALWAYS = ["expo", "react", "react-dom", "react-native", "react-native-web", "@expo/metro-runtime"]

const missing = EXPO_NAMES.filter((n) => !ALL[n])
if (missing.length > 0) console.log("sdkVersions: no version found for", missing.join(", "))
if (Object.keys(bundled).length === 0) console.log("sdkVersions: bundledNativeModules.json not found, tried", BUNDLED_CANDIDATES.join(", "))

const VALID_NAME = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/

const resolveVersion = (name, requested) => {
    if (name.startsWith("@expo-google-fonts/")) return FONT_VERSION
    const known = ALL[name] ?? versionFor(name)
    if (known) return known
    const asked = typeof requested === "string" ? requested.trim() : ""
    if (asked && asked !== "latest" && asked !== "*") return asked
    console.log("sdkVersions: no pinned version for", name)
    return "*"
}

export const pinPackageJson = (content) => {
    try {
        const pkg = JSON.parse(content)
        const deps = {}
        const source = { ...(pkg.devDependencies || {}), ...(pkg.dependencies || {}) }
        for (const [name, requested] of Object.entries(source)) {
            if (!VALID_NAME.test(name)) continue
            deps[name] = resolveVersion(name, requested)
        }
        for (const name of ALWAYS) if (ALL[name]) deps[name] = ALL[name]
        const { devDependencies, ...rest } = pkg
        return JSON.stringify({ ...rest, main: "node_modules/expo/AppEntry.js", dependencies: deps }, null, 2)
    } catch {
        return content
    }
}